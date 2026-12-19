# Age Player

Open a passphrase-encrypted [age](https://age-encryption.org/) video in your browser. The player asks for the original passphrase, verifies the entire file, and starts playback on your device. Everything needed for playback is in [AgePlayer.html](AgePlayer.html).

![Age Player's opening screen with the Choose file button beside a moonlit lake](docs/player.jpg)

## Play a video

1. Download the project ZIP and extract it. On Windows, right-click the ZIP and choose **Extract All**.
2. Double-click **AgePlayer.html** in the extracted folder. Use a current version of Microsoft Edge or Google Chrome. The player opens from your computer and works offline.
3. Click **Choose file** or drag a file such as `recording.mp4.age` into the window.
4. Enter the original passphrase and click **Unlock & play**.
5. Click **Lock** or press **L** before stepping away. Playback also locks when the video ends.

You can move the HTML file by itself. You only need Node.js if you want to change the source or run the tests. The GitHub file preview cannot play local recordings.

## Controls

| Action | Keyboard |
| --- | --- |
| Choose a file | Ctrl + O |
| Play or pause | Space |
| Skip 10 seconds | ← or → |
| Adjust volume | ↑ or ↓ |
| Mute or unmute | M |
| Toggle full screen | F |
| Stop and require the passphrase again | L |

Use the timeline to seek. The speed menu offers playback from 0.5× to 2×.

## Compatibility and troubleshooting

| What you see | What to do |
| --- | --- |
| A request for a private key | The player supports age v1 passphrase files in binary or ASCII-armored form. If the file was encrypted for a recipient, ask the sender for a passphrase-encrypted copy. |
| Incorrect password | Check capitalization, spaces and keyboard layout. The player has no password recovery feature. |
| Verification failed | The file may be incomplete or damaged. Obtain another copy from its source. |
| The password worked but the video won’t play | Browser codec support varies. Try an MP4 with H.264 video and AAC audio. |
| The progress bar is taking a while | The player checks the full file before showing a frame. Large files can require substantial memory and temporary storage. |

## Privacy

- Use a copy of the player you trust. Enter your passphrase only in the local player.
- The player does not upload videos, store passwords, or export decrypted files. A dedicated worker handles decryption using [age-encryption](https://github.com/FiloSottile/typage).
- **Pause** leaves the recording unlocked. **Lock** stops playback, revokes the temporary media URL and clears the player. The browser and operating system may use temporary storage. The player cannot guarantee secure erasure.
- Keep private media, passphrases and keys outside the repository. Share only files you have permission to distribute.

## Build and test

Use Node.js 22.12 or newer and npm. Run these commands from the project root.

```sh
npm ci --ignore-scripts
npm run build
npm test
```

The install step downloads the pinned dependencies. The build generates the standalone HTML and third-party notices. The tests use random in-memory data and exercise passphrase handling, armored input, rejection of damaged files, and the embedded notices. Run `npm run check` to verify that the generated files match the source without overwriting them.

| Path | Purpose |
| --- | --- |
| [src/shell.html](src/shell.html) and [src/player.css](src/player.css) | Layout, controls and styles |
| [src/player.js](src/player.js) | File selection, password prompt, playback and locking |
| [src/decrypt-worker.js](src/decrypt-worker.js) | age decryption, verification and progress messages |
| [src/poster.js](src/poster.js) | Original canvas illustration |
| [scripts/build.mjs](scripts/build.mjs) | Bundling, content security policy and license notices |
| [test/player.test.mjs](test/player.test.mjs) | Automated tests |

To save your own copy on GitHub, follow the [publishing guide](docs/PUBLISHING.md).

## License

The original project files are available under the [MIT License](LICENSE). Retain the copyright and permission notice when redistributing the software or substantial portions of it.

The bundled components retain their own licenses. The [third-party notices](THIRD_PARTY_NOTICES.txt) include the full texts for `age-encryption` (BSD-3-Clause), the Noble and Scure libraries (MIT), and Manrope (SIL Open Font License 1.1). The standalone file includes these notices under **Help → Software credits and licenses**.

Age Player is an independent project. The license covers the software and grants no rights to any recordings you play.
