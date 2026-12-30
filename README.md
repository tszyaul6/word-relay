# Word Relay · 密語接力

An offline team word game for two phones. Each team gets four fixed, numbered keywords displayed in English and Taiwan Traditional Chinese.

## Open the app

Build with `npm run build` (Node.js 20 or newer, no npm install required). Copy the resulting `index.html` to both phones and open it in a browser that supports local HTML. The file embeds the card library, styles, QR encoder, and QR decoder.

If the phone opens HTML in a file preview that cannot run scripts, use a browser or local web-server app that can serve the file on the phone. Live camera permissions depend on the browser and how the page was opened. Use **Scan from photo** with a saved room QR image if live camera access is unavailable.

## Play

1. On one phone, choose **Create a room**. Scan its QR using **Join a room** on the second phone.
2. Tap **Start** on each phone. After three seconds, turn the phones toward their teams and tap **Reveal cards**.
3. Use **Draw clue code** independently, for example on a third device. Both teams use their own board for the whole game. Give clues and track guesses and scores at the table.
4. Open **⋯** for **Next Game** or **Redeal Cards**. The phone that joined the latest deal shows the QR for the new deal. The other phone scans it, or a replacement phone scans it through **Join a room**. Keep the phone with the complete history in play.

The QR carries the previous card IDs and the upcoming host’s four card IDs in library order. It prevents accidental duplicates and works without a connection. The shared library can be used to look up decoded IDs, so players should treat the QR as setup material. After the library runs out, the newest eight cards remain excluded and older cards become available again.

## Card library

`cards.json` holds 440 original bilingual entries. To substitute a deck, supply English and Traditional Chinese labels and a unique two-character uppercase alphanumeric ID for each entry. Rebuild and use the same build on both phones. See [third-party notices](THIRD_PARTY.md) for the bundled QR code.
