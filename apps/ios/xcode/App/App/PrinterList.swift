import CoreBluetooth
import SwiftUI
import UIKit

/// What the printer list shows. Likely printers (known name or service) come first; nothing is hidden for good.
final class PrinterList: ObservableObject {
    struct Device: Identifiable {
        let id: UUID
        var name: String?
        var likely: Bool
    }

    @Published var devices: [Device] = []
    @Published var bluetooth: CBManagerState = .unknown
    var onEnd: ((UUID?) -> Void)?
    private let names: [String]
    private let services: Set<CBUUID>

    init(names: [String], services: Set<CBUUID>) {
        self.names = names
        self.services = services
    }

    /// Devices keep the place where they first appeared, so a row never moves under a finger.
    func add(id: UUID, name: String?, services advertised: [CBUUID]) {
        let likely = names.contains { name?.hasPrefix($0) == true } || !services.isDisjoint(with: advertised)
        if let i = devices.firstIndex(where: { $0.id == id }) {
            if devices[i].name == nil, name != nil { devices[i].name = name }
            if likely, !devices[i].likely { devices[i].likely = true }
        } else {
            devices.append(Device(id: id, name: name, likely: likely))
        }
    }

    func end(_ id: UUID?) {
        let tell = onEnd
        onEnd = nil
        tell?(id)
    }
}

/// Closing the sheet in any way counts as "no printer chosen".
final class PrinterListController: UIHostingController<PrinterListView> {
    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        if isBeingDismissed { rootView.list.end(nil) }
    }
}

struct PrinterListView: View {
    @ObservedObject var list: PrinterList
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Group {
                if let problem { message(problem) } else { devices }
            }
            .navigationTitle(Text("Choose your printer"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { choose(nil) }
                }
            }
        }
    }

    private var problem: LocalizedStringKey? {
        switch list.bluetooth {
        case .poweredOff: return "Bluetooth is off. Turn it on in Control Center."
        case .unauthorized: return "FOTITAS may not use Bluetooth. Allow it in Settings → FOTITAS."
        case .unsupported: return "This device has no Bluetooth. (The simulator has none either.)"
        default: return nil
        }
    }

    private func message(_ text: LocalizedStringKey) -> some View {
        Text(text)
            .multilineTextAlignment(.center)
            .foregroundStyle(.secondary)
            .padding(32)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var devices: some View {
        List {
            Section {
                rows(list.devices.filter { $0.likely })
                HStack(spacing: 12) {
                    ProgressView()
                    Text("Searching… Turn the printer on and keep it near.").foregroundStyle(.secondary)
                }
            } header: { Text("Printers") }
            let others = list.devices.filter { !$0.likely && $0.name != nil }
            if !others.isEmpty {
                Section { rows(others) } header: { Text("Other devices") }
            }
            let unnamed = list.devices.filter { !$0.likely && $0.name == nil }
            if !unnamed.isEmpty {
                Section {
                    DisclosureGroup { rows(unnamed) } label: { Text("Devices without a name") }
                }
            }
        }
    }

    private func rows(_ devices: [PrinterList.Device]) -> some View {
        ForEach(devices) { device in
            Button { choose(device.id) } label: {
                if let name = device.name { Text(verbatim: name) } else { Text(verbatim: "? " + device.id.uuidString.suffix(6)) }
            }
            .foregroundStyle(.primary)
        }
    }

    private func choose(_ id: UUID?) {
        list.end(id)
        dismiss()
    }
}
