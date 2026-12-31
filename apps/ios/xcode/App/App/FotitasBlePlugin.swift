import Capacitor
import CoreBluetooth
import SwiftUI
import UIKit

/// The only native Bluetooth code of FOTITAS (task 2.13). Its other half is src/engine/transport/capacitor.js.
///
/// - Never changes, splits, merges or retries bytes. Order, pacing and heat stay with the web code.
/// - A fast write waits until the iPhone has room for it (`canSendWriteWithoutResponse`). Only exception: the first write of a
///   connection, see `sendFast`; the app log says so when it was used.
/// - One printer at a time, one write at a time. Everything runs on the main queue.
@objc(FotitasBlePlugin)
final class FotitasBlePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "FotitasBlePlugin"
    let jsName = "FotitasBle"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "reset", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "discover", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "subscribe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disconnect", returnType: CAPPluginReturnPromise)
    ]

    private static let timeout: TimeInterval = 15
    /// Long enough for a printer that pauses to cool down; after that the link counts as stuck.
    private static let writeTimeout: TimeInterval = 60
    private static let closeTimeout: TimeInterval = 3

    /// One open (or opening) connection.
    private final class Link {
        let peripheral: CBPeripheral
        let session: Int
        var open = false
        var chars: [[CBCharacteristic]] = []
        var servicesLeft = 0
        var wroteFast = false
        var connectCall: CAPPluginCall?
        var discoverCall: CAPPluginCall?
        var subscribeCalls: [(CBCharacteristic, CAPPluginCall)] = []
        var writeCall: CAPPluginCall?
        var waiting: (data: Data, char: CBCharacteristic)?

        init(_ peripheral: CBPeripheral, session: Int) {
            self.peripheral = peripheral
            self.session = session
        }

        func rejectAll(_ message: String) {
            let calls = [connectCall, discoverCall, writeCall].compactMap { $0 } + subscribeCalls.map { $0.1 }
            connectCall = nil
            discoverCall = nil
            writeCall = nil
            waiting = nil
            subscribeCalls = []
            calls.forEach { $0.reject(message, "NetworkError") }
        }
    }

    private var central: CBCentralManager?
    private var stateCalls: [CAPPluginCall] = []
    private var found: [UUID: CBPeripheral] = [:]
    private var link: Link?
    /// Connections we ended, until iOS confirms it. A new connection to the same printer waits for that, so old events never reach it.
    private var closing: [UUID: Link] = [:]
    private var waitingConnect: (id: UUID, call: CAPPluginCall)?
    private var sessions = 0
    private var pickCall: CAPPluginCall?
    private var list: PrinterList?

    /// Created on first use, so iOS asks for Bluetooth only when the person wants a printer.
    private func manager() -> CBCentralManager {
        if let central { return central }
        let created = CBCentralManager(delegate: self, queue: .main, options: [CBCentralManagerOptionShowPowerAlertKey: false])
        central = created
        return created
    }

    // MARK: Calls from the web code

    /// The page (re)started: it knows no printer, so an old connection or list must not stay open behind its back.
    @objc func reset(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.link != nil || self.waitingConnect != nil { self.close("The app page restarted") }
            if let list = self.list {
                list.end(nil)
                self.bridge?.viewController?.presentedViewController?.dismiss(animated: false)
            }
            call.resolve()
        }
    }

    @objc func state(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.manager().state == .unknown { self.stateCalls.append(call) } else { self.answerState(call) }
        }
    }

    private func answerState(_ call: CAPPluginCall) {
        call.resolve(["state": manager().state == .poweredOn ? "on" : "off"])
    }

    @objc func pick(_ call: CAPPluginCall) {
        let names = call.getArray("names", String.self) ?? []
        let services = Set((call.getArray("services", String.self) ?? []).map { CBUUID(string: $0) })
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            guard self.pickCall == nil, let host = self.bridge?.viewController else {
                return call.reject("The printer list is already open", "InvalidStateError")
            }
            guard host.presentedViewController == nil else {   // presenting now would do nothing and block the list for good
                return call.reject("Another window is open: close it and try again", "InvalidStateError")
            }
            let list = PrinterList(names: names, services: services)
            list.onEnd = { [weak self] id in self?.endPick(id) }
            self.pickCall = call
            self.list = list
            self.found = [:]
            list.bluetooth = self.manager().state
            self.scanIfReady()
            host.present(PrinterListController(rootView: PrinterListView(list: list)), animated: true)
        }
    }

    /// No service filter: many cheap printers do not say what they are, so the list shows everything and puts likely printers first.
    private func scanIfReady() {
        guard list != nil, manager().state == .poweredOn, !manager().isScanning else { return }
        manager().scanForPeripherals(withServices: nil, options: nil)
    }

    private func endPick(_ id: UUID?) {
        guard let call = pickCall else { return }
        let name = id.flatMap { id in list?.devices.first { $0.id == id }?.name }
        pickCall = nil
        list = nil
        if manager().state == .poweredOn { manager().stopScan() }
        guard let id, found[id] != nil else { return call.reject("No printer chosen", "NotFoundError") }
        call.resolve(["id": id.uuidString, "name": name ?? ""])
    }

    @objc func connect(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        DispatchQueue.main.async {
            guard self.manager().state == .poweredOn else { return call.reject("Bluetooth is off or not allowed", "NetworkError") }
            guard let uuid = UUID(uuidString: id), let peripheral = self.found[uuid] ?? self.manager().retrievePeripherals(withIdentifiers: [uuid]).first else {
                return call.reject("Unknown printer: pick it first", "NotFoundError")
            }
            self.close("Another connection was opened")
            self.found[uuid] = peripheral   // CoreBluetooth forgets a printer nobody holds on to
            if self.closing[uuid] != nil { self.waitingConnect = (uuid, call) } else { self.open(peripheral, call) }
        }
    }

    private func open(_ peripheral: CBPeripheral, _ call: CAPPluginCall) {
        sessions += 1
        let link = Link(peripheral, session: sessions)
        link.connectCall = call
        self.link = link
        peripheral.delegate = self
        manager().connect(peripheral, options: nil)
        // CoreBluetooth itself waits forever.
        after(link, Self.timeout, { $0.connectCall != nil }, "The printer did not answer. Is it on and near?")
    }

    /// iOS confirmed the end of an old connection (or stayed silent too long): a waiting new one may start.
    private func finishClosing(_ id: UUID) {
        closing[id] = nil
        guard let waiting = waitingConnect, waiting.id == id else { return }
        waitingConnect = nil
        guard manager().state == .poweredOn, let peripheral = found[id] else { return waiting.call.reject("Bluetooth is off or not allowed", "NetworkError") }
        open(peripheral, waiting.call)
    }

    @objc func discover(_ call: CAPPluginCall) {
        withLink(call) { link in
            guard link.discoverCall == nil else { return call.reject("Already looking at the printer's services", "InvalidStateError") }
            link.discoverCall = call
            link.peripheral.discoverServices(nil)
            self.after(link, Self.timeout, { $0.discoverCall != nil }, "The printer did not show its services")
        }
    }

    @objc func subscribe(_ call: CAPPluginCall) {
        withLink(call) { link in
            guard let char = self.char(call, link) else { return call.reject("Unknown characteristic", "NotFoundError") }
            if char.isNotifying { return call.resolve() }
            link.subscribeCalls.append((char, call))
            link.peripheral.setNotifyValue(true, for: char)
        }
    }

    @objc func write(_ call: CAPPluginCall) {
        let withResponse = call.getBool("withResponse") ?? false
        withLink(call) { link in
            guard let char = self.char(call, link) else { return call.reject("Unknown characteristic", "NotFoundError") }
            guard let text = call.getString("data"), let data = Data(base64Encoded: text) else { return call.reject("Bad data", "DataError") }
            guard link.writeCall == nil else { return call.reject("Another write is still running", "InvalidStateError") }
            let most = link.peripheral.maximumWriteValueLength(for: withResponse ? .withResponse : .withoutResponse)
            guard data.count <= most else {
                return call.reject("\(data.count) bytes is too long for this printer link (at most \(most)): nothing was sent", "DataError")
            }
            link.writeCall = call
            self.after(link, Self.writeTimeout, { $0.writeCall === call }, "The printer stopped taking data")
            if withResponse {
                link.peripheral.writeValue(data, for: char, type: .withResponse)
            } else {
                link.waiting = (data, char)
                self.sendFast(link)
            }
        }
    }

    @objc func disconnect(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        DispatchQueue.main.async {
            if self.link?.peripheral.identifier.uuidString == id || self.waitingConnect?.id.uuidString == id { self.close("Closed by FOTITAS") }
            call.resolve()
        }
    }

    // MARK: Helpers

    private func withLink(_ call: CAPPluginCall, _ body: @escaping (Link) -> Void) {
        let id = call.getString("id") ?? "", session = call.getInt("session") ?? 0
        DispatchQueue.main.async {
            guard let link = self.link, link.open, link.session == session, link.peripheral.identifier.uuidString == id else {
                return call.reject("Printer disconnected", "NetworkError")
            }
            body(link)
        }
    }

    private func char(_ call: CAPPluginCall, _ link: Link) -> CBCharacteristic? {
        let at = (call.getString("char") ?? "").split(separator: "/").compactMap { Int($0) }
        guard at.count == 2, link.chars.indices.contains(at[0]), link.chars[at[0]].indices.contains(at[1]) else { return nil }
        return link.chars[at[0]][at[1]]
    }

    private func after(_ link: Link, _ seconds: TimeInterval, _ stillWaiting: @escaping (Link) -> Bool, _ message: String) {
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [weak self, weak link] in
            guard let self, let link, self.link === link, stillWaiting(link) else { return }
            self.close(message)
        }
    }

    /// Sends the waiting fast write if the iPhone has room; otherwise `peripheralIsReady` calls this again.
    /// The first write of a connection does not ask: nothing is queued yet, and iOS can say "not ready" there without ever calling back.
    private func sendFast(_ link: Link) {
        let room = link.peripheral.canSendWriteWithoutResponse
        guard let (data, char) = link.waiting, room || !link.wroteFast else { return }
        link.wroteFast = true
        link.waiting = nil
        link.peripheral.writeValue(data, for: char, type: .withoutResponse)
        let call = link.writeCall
        link.writeCall = nil
        call?.resolve(["room": room])
    }

    /// Ends the current connection now. A write that still waits here is never sent; what iOS already took may still arrive.
    private func close(_ reason: String) {
        waitingConnect?.call.reject(reason, "NetworkError")
        waitingConnect = nil
        guard let link else { return }
        self.link = nil
        link.rejectAll(reason)
        if manager().state == .poweredOn, link.peripheral.state != .disconnected {
            let id = link.peripheral.identifier
            closing[id] = link
            manager().cancelPeripheralConnection(link.peripheral)
            DispatchQueue.main.asyncAfter(deadline: .now() + Self.closeTimeout) { [weak self] in
                if let self, self.closing[id] === link { self.finishClosing(id) }
            }
        }
        tellClosed(link, reason)
    }

    private func tellClosed(_ link: Link, _ reason: String) {
        guard link.open else { return }
        link.open = false
        notifyListeners("disconnected", data: ["id": link.peripheral.identifier.uuidString, "session": link.session, "reason": reason])
    }
}

// MARK: - Finding and connecting

extension FotitasBlePlugin: CBCentralManagerDelegate {
    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        list?.bluetooth = central.state
        if central.state != .unknown {
            stateCalls.forEach(answerState)
            stateCalls = []
        }
        if central.state == .poweredOn {
            scanIfReady()
        } else {
            closing = [:]
            close(central.state == .poweredOff ? "Bluetooth was turned off" : "Bluetooth is not available (state \(central.state.rawValue))")
        }
    }

    func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi: NSNumber) {
        found[peripheral.identifier] = peripheral
        let name = advertisementData[CBAdvertisementDataLocalNameKey] as? String ?? peripheral.name
        let services = advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] ?? []
        list?.add(id: peripheral.identifier, name: name, services: services)
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        guard let link, link.peripheral === peripheral, let call = link.connectCall else { return }
        link.connectCall = nil
        link.open = true
        call.resolve([
            "session": link.session,
            "maxNoResponse": peripheral.maximumWriteValueLength(for: .withoutResponse),
            "maxWithResponse": peripheral.maximumWriteValueLength(for: .withResponse)
        ])
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
        if closing[peripheral.identifier] != nil { return finishClosing(peripheral.identifier) }
        guard let link, link.peripheral === peripheral else { return }
        self.link = nil
        link.rejectAll(error?.localizedDescription ?? "Could not connect")
    }

    func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
        // The end of a connection we closed ourselves: already reported, and it must not touch a newer one.
        if closing[peripheral.identifier] != nil { return finishClosing(peripheral.identifier) }
        guard let link, link.open, link.peripheral === peripheral else { return }
        let reason = error.map { "\($0.localizedDescription) (\(($0 as NSError).domain) \(($0 as NSError).code))" } ?? "The printer closed the connection"
        self.link = nil
        link.rejectAll("Printer disconnected")
        tellClosed(link, reason)
    }
}

// MARK: - Talking to the printer

extension FotitasBlePlugin: CBPeripheralDelegate {
    private func current(_ peripheral: CBPeripheral) -> Link? {
        guard let link, link.open, link.peripheral === peripheral else { return nil }
        return link
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        guard let link = current(peripheral), link.discoverCall != nil else { return }
        let services = peripheral.services ?? []
        if error != nil || services.isEmpty { return answerDiscover(link, error) }
        link.servicesLeft = services.count
        services.forEach { peripheral.discoverCharacteristics(nil, for: $0) }
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        guard let link = current(peripheral), link.discoverCall != nil else { return }
        link.servicesLeft -= 1   // a service that fails shows up empty, the others still count
        if link.servicesLeft == 0 { answerDiscover(link, nil) }
    }

    private func answerDiscover(_ link: Link, _ error: Error?) {
        let call = link.discoverCall
        link.discoverCall = nil
        if let error { call?.reject(error.localizedDescription, "NetworkError"); return }
        let services = link.peripheral.services ?? []
        link.chars = services.map { $0.characteristics ?? [] }
        call?.resolve(["services": services.map { service in
            ["uuid": service.uuid.uuidString, "chars": (service.characteristics ?? []).map { char in
                ["uuid": char.uuid.uuidString, "properties": Self.names(char.properties)] as [String: Any]
            }] as [String: Any]
        }])
    }

    private static func names(_ properties: CBCharacteristicProperties) -> [String] {
        let all: [(CBCharacteristicProperties, String)] = [
            (.broadcast, "broadcast"), (.read, "read"), (.writeWithoutResponse, "writeWithoutResponse"), (.write, "write"),
            (.notify, "notify"), (.indicate, "indicate"), (.authenticatedSignedWrites, "authenticatedSignedWrites")
        ]
        return all.filter { properties.contains($0.0) }.map { $0.1 }
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
        guard let link = current(peripheral) else { return }
        let calls = link.subscribeCalls.filter { $0.0 === characteristic }
        link.subscribeCalls.removeAll { $0.0 === characteristic }
        for (_, call) in calls {
            if let error { call.reject(error.localizedDescription, "NetworkError") } else { call.resolve() }
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        guard error == nil, let link = current(peripheral), let data = characteristic.value else { return }
        for (i, chars) in link.chars.enumerated() {
            guard let j = chars.firstIndex(where: { $0 === characteristic }) else { continue }
            notifyListeners("value", data: ["id": peripheral.identifier.uuidString, "session": link.session, "char": "\(i)/\(j)", "data": data.base64EncodedString()])
            return
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
        guard let link = current(peripheral), link.waiting == nil, let call = link.writeCall else { return }
        link.writeCall = nil
        if let error { call.reject(error.localizedDescription, "NetworkError") } else { call.resolve() }
    }

    func peripheralIsReady(toSendWriteWithoutResponse peripheral: CBPeripheral) {
        if let link = current(peripheral) { sendFast(link) }
    }
}
