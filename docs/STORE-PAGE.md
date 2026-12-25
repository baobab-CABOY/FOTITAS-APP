# App Store page for FOTITAS 1.0 (draft)

Started 2026-12-25 with the `aso` skill. **Proposal, not decided by the owner.** Order of work: `ROADMAP.md` stage 2. Nothing is sent to Apple from this file. Check the counts after an edit: `python3 scripts/store-page-check.py`.

## 1. Text

The words in name, subtitle and keywords are what Apple searches, so no word is used twice. The description is for people, not for search.

| Field | English | French | Max |
|---|---|---|---|
| Name | FOTITAS: Mini Printer Art | FOTITAS : mini imprimante | 30 |
| Subtitle | Thermal photo strips & zines | Photo thermique, zine et art | 30 |
| Keywords | sticker,receipt,bluetooth,pocket,booth,collage,doodle,pixel,journal,scrapbook,portable,poster,paper | autocollant,ticket,bluetooth,poche,photomaton,collage,dessin,pixel,journal,scrapbooking,affiche | 100 |
| Promotional text | Stop scrolling, start rolling. Turn a photo into a strip, a zine or a sticker on your tiny printer. Free, no account needed. | Lâchez l'écran, déroulez le papier. Transformez une photo en bande, en zine ou en autocollant. Gratuit, sans compte. | 170 |

### Description, English

> Turn any photo into tiny-printer art.
>
> Take a picture or open one, choose a look, and watch it come out on paper. FOTITAS prints over Bluetooth on mini thermal printers.
>
> MAKE
> • Photo strips, stickers and sticker sheets
> • An 8-page zine from one sheet of paper
> • Long murals and big posters in strips
> • Receipts for silly things
> • Double exposures, sketches, pixel art and funny mirrors
>
> SIMPLE
> • Free, with no account and no ads
> • Your pictures stay on your phone
> • Works without internet
> • A Stop button, and pauses so the printer does not overheat
>
> YOUR PRINTER
> You need a Bluetooth mini thermal printer. Not every model works. See the printers that have really printed with FOTITAS on our website before you buy one.
>
> FOTITAS is independent and not affiliated with any printer maker.

### Description, French

> Transformez vos photos en petites œuvres de papier.
>
> Prenez une photo ou ouvrez-en une, choisissez un style et regardez-la sortir sur papier. FOTITAS imprime par Bluetooth sur les mini imprimantes thermiques.
>
> CRÉER
> • Bandes photo, autocollants et planches d'autocollants
> • Un zine de 8 pages avec une seule feuille
> • De longues murales et de grandes affiches en bandes
> • Des reçus pour rire
> • Doubles expositions, croquis, pixel art et miroirs déformants
>
> SIMPLE
> • Gratuit, sans compte et sans publicité
> • Vos photos restent sur votre téléphone
> • Fonctionne sans internet
> • Un bouton Stop, et des pauses pour éviter la surchauffe
>
> VOTRE IMPRIMANTE
> Il vous faut une mini imprimante thermique Bluetooth. Tous les modèles ne fonctionnent pas. Avant d'en acheter une, consultez sur notre site la liste de celles qui ont vraiment imprimé avec FOTITAS.
>
> FOTITAS est indépendant et n'est affilié à aucun fabricant d'imprimantes.

## 2. Screenshots, in this order

The first three do most of the work. Each shows the real app or a real print, no printer logo.

| # | Picture | English | French |
|---|---|---|---|
| 1 | A real print coming out, the photo on the phone beside it | Any photo. Tiny printer. Art. | Une photo. Du papier. De l'art. |
| 2 | One photo, six different prints | One photo, so many prints | Une photo, mille tirages |
| 3 | A hand folding the 8-page zine | A zine from one sheet | Un zine, une feuille |
| 4 | Strips on a fridge or in a journal | Strips, stickers, receipts | Bandes, autocollants, reçus |
| 5 | A long mural on a wall | Go as long as the roll | Aussi long que le rouleau |
| 6 | The main screen | Free. No account. No ads. | Gratuit. Sans compte. Sans pub. |

Preview video, 15 to 30 seconds: mostly the app's own screen, understandable without sound. Confirm picture sizes in App Store Connect when uploading.

## 3. Category

Main: Photo & Video. Second: Graphics & Design.

## 4. Must be true before this text is used

| Line | Needs |
|---|---|
| "Works without internet" | Airplane mode test on the iPhone build |
| "Your pictures stay on your phone", "no account" | The 1.0 build has no cloud, accounts or Community |
| Every item under MAKE | That mod works on the iPhone build. Receipts has an open bug with "Current photo" (`STATUS.md`) |
| "See the printers on our website" | The page with real prints exists. It does not today |
| "Pauses so the printer does not overheat" | Heat rules proven in the native app |
| The name | Trademark search (`LAUNCH-CHECKLIST.md` E). A quick web search on 2026-12-25 showed no app called FOTITAS; that is not a trademark search |
| Privacy and support links | `LAUNCH-CHECKLIST.md` A1 to A3 |

## 5. After launch

Reply to every review. Ask for a rating only after a good print, through Apple's own window. Change one thing at a time. How often people search each keyword is **unknown**: these words come from what the app does and how similar apps describe themselves.
