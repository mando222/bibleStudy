# Installing Open Bible Study

Open Bible Study is free and runs fully offline once installed. It's around a
**300 MB** download (the whole Bible database — many translations, original
languages, lexicons — is built in).

Because this is an independent open-source project, the installers are **not
code-signed** by Apple or Microsoft. That's normal for free software, but your
operating system will show a one-time warning the first time you open it. Here's
how to get past it on each platform.

---

## macOS

The Mac download is **Apple Silicon only** (M1/M2/M3/M4):
`Open Bible Study-<version>-mac-arm64.dmg`

> **Intel Macs aren't supported by the published builds.** Rosetta can't run an Apple Silicon
> app on an Intel machine, so there's no download that will work. You can still build from
> source — see the README.

Steps:

1. Open the `.dmg` and drag **Open Bible Study** into your **Applications** folder.
2. The first time you open it, macOS says the app *"can't be opened because Apple cannot
   check it for malicious software."* That's the unsigned-app warning — expected for free,
   independently published software.
3. Clear it once. The reliable route on current macOS:
   **System Settings → Privacy & Security** → scroll to **Security**, where a line about
   "Open Bible Study" offers **Open Anyway**. Click it and confirm.
   Right-click (or Control-click) the app → **Open** also works on some macOS versions, but it
   does not reliably clear this prompt for an app signed the way ours is — use the setting above
   if it doesn't.

   If neither works, the Terminal always does:
   ```bash
   xattr -cr "/Applications/Open Bible Study.app"
   ```

After that first time, it opens like any other app.

### Updating later

See [Updating on a computer](#updating-on-a-computer). If you use 0.7.0 or earlier, update by hand
once more: download the `.dmg`, quit Open Bible Study, drag the new copy into Applications and choose
**Replace**. After that the app can update itself.

<details>
<summary>If macOS says the app <em>"is damaged and can't be opened"</em></summary>

That wording means the signature is invalid rather than merely untrusted, and right-click →
Open won't clear it. It affects **versions 0.2.0 and earlier**, which were published without a
valid signature. Either download 0.2.1 or later, or strip the download flag by hand:

```bash
xattr -cr "/Applications/Open Bible Study.app"
```

Then open the app normally.
</details>

---

## Windows

1. Run `Open Bible Study-<version>-setup.exe`.
2. Windows **SmartScreen** may say *"Windows protected your PC."* Click
   **More info** → **Run anyway**.
3. Follow the installer; it creates a Start-menu and desktop shortcut.

---

## Linux

Two formats are provided:

- **AppImage** (works on most distros, no install):
  ```bash
  chmod +x "Open Bible Study-<version>-x86_64.AppImage"
  ./"Open Bible Study-<version>-x86_64.AppImage"
  ```
- **Debian/Ubuntu** (`.deb`):
  ```bash
  sudo dpkg -i "open-bible-study_<version>_amd64.deb"
  ```

---

## Updating on a computer

When launch checks are enabled, the app checks GitHub for a new version once a day. If there is one,
a bar appears at the top of the reader:

1. Choose **Download**. You can keep reading while the app downloads the new version, checks it
   against the checksum GitHub publishes, and gets it ready.
2. Choose **Restart** when it suits you. The app saves open notes, closes, and reopens as the new
   version. On Windows this can take a minute or two.

Nothing is downloaded or installed until you choose it. In **Settings → Updates** you can turn off
the daily check or choose **Check now** at any time. Your notes, highlights and settings stay.

The app updates itself on a Mac when it is in a folder you can change, such as Applications, on
Windows when you used the installer, and on Linux when you use the AppImage. Otherwise, including with
the `.deb` package, **Download** saves the installer to your Downloads folder for you to open. The app
also falls back to this if an update didn't take.

---

## Android

On a phone or tablet running Android 7 or later, open the project's [GitHub releases](https://github.com/mando222/bibleStudy/releases) and choose `Open-Bible-Study-Android-<version>.apk` under Assets on a release that includes Android. Tap the downloaded file, allow your browser or file manager to install apps if prompted, then choose **Install**. The first launch prepares the offline library.

For later versions, open the app’s settings gear and choose **App updates → Check now**. When an update is available, tap **Download update**. If prompted, allow Open Bible Study to install apps from this source. Return to the app, tap **Install update**, and confirm in Android. Your notes and highlights carry over.

## The desktop AI assistant (optional)

The study features — reading, parallel translations, Strong's numbers,
interlinear, lexicons, notes, search — all work immediately, offline, with no
setup.

The **Assistant** is optional and needs an AI server. The app doesn't include
one. You can use:

- a program on your own computer or home network, such as
  [Ollama](https://ollama.com), [LM Studio](https://lmstudio.ai) or
  [llama.cpp](https://github.com/ggml-org/llama.cpp), or
- an online service with an OpenAI-compatible API.

To connect:

1. Open **Assistant** in the top toolbar.
2. Enter the server's address. Ollama on the same computer is
   `http://localhost:11434`. For another machine, use its address and port, for
   example `http://192.168.1.20:8080`.
3. Add an API key if the server needs one, then choose **Connect**.

The app picks a model from those the server offers. The gear at the top of the
assistant, or **AI assistant** in **Settings**, lets you choose another one or change
servers.

On a Mac, macOS asks to let the app find devices on your local network the first time
you connect to a server at home. Choose **Allow** and the app connects by itself. If
macOS doesn't ask, choose **Open System Settings** in the app and turn on Open Bible
Study under **Privacy & Security → Local Network**.

**What is sent.** Your questions go to the server you connect, along with the
passages, notes and parts of added documents used to answer them. Nothing is sent
until you connect one. The API key is encrypted by your operating system and is
left out of study backups. On a Mac this uses your keychain, so macOS may ask for
permission.

**Search by meaning.** If the server also has an embedding model, such as
`nomic-embed-text`, choose it under the gear and build the index from the
Documents panel. You can do without one: when a question names no passage, the
assistant asks your server where to look and also searches by keywords.

**Coming from 0.7.0 or earlier?** The app used to download its own models. They
are no longer used, and the gear shows a button to delete them and free the space.

---

## Something wrong?

This is early software. If it won't open or behaves oddly, note what you did and
what happened — that feedback is exactly what this trial is for.
