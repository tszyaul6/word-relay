# Word Relay · 密語接力

An offline team word game for two phones. Each team gets four fixed, numbered keywords displayed in English and Taiwan Traditional Chinese.

## Open the app

Build with `npm run build` (Node.js 20 or newer, no npm install required). Copy the resulting `index.html` to both phones and open it in a browser that supports local HTML. The file embeds the card library, styles, QR encoder, and QR decoder.

If the phone opens HTML in a file preview that cannot run scripts, use a browser or local web-server app that can serve the file on the phone. Live camera permissions depend on the browser and how the page was opened. Use **Scan from photo** with a saved room QR image if live camera access is unavailable.

## Play

1. On one phone, choose **Create a room**. Choose **Join a room** on the second phone to open the camera and scan the QR. Use **Open camera** to retry permission or **Scan from photo** to use a saved QR image.
2. Tap **Start** on each phone. Turn each phone toward its team during the three-second countdown. The cards appear automatically.
3. In landscape, double-tap the board to show or hide the words. Rotate to portrait for slot numbers and room controls. The last visibility choice survives a refresh. Use **Draw clue code** independently, for example on a third device. Hide or reveal the digits with the portrait button or by double-tapping the landscape screen. Both teams use their own board for the whole game. Give clues and track guesses and scores at the table.
4. Open **⋯** for **Next Game** or **End Game**. End Game returns that phone to the home screen. The phone that joined the latest deal shows the QR for the new deal. The other phone scans it, or a replacement phone scans it through **Join a room**. Keep the phone with the complete history in play.

The countdown and board share the `#/cards` route. Use your browser’s Back and Forward buttons to move between app screens. Tap **Reset game history**, then **Confirm reset?**, to clear this tab’s saved room and used cards. Each phone manages its own copy.

The QR carries the previous card IDs and the upcoming host’s four card IDs in library order. It prevents accidental duplicates and works without a connection. The shared library can be used to look up decoded IDs, so players should treat the QR as setup material. After the library runs out, the newest eight cards remain excluded and older cards become available again.

## Card library

`cards.json` holds 1,513 English and Taiwan Traditional Chinese entries from ZinkLu’s list, Word Relay’s original deck, and the Decrypto research benchmark. The benchmark additions are licensed for noncommercial use. See [card library sources and localization](CARD_LIBRARIES.md) for the source counts, wording changes, and how to switch decks. See [third-party notices](THIRD_PARTY.md) for attribution.
