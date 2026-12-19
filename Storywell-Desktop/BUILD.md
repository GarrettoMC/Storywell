# Rebuilding the desktop edition

The files in app/ are the complete application. No npm dependencies are needed by the renderer or main process. The main process runs inside Electron. Use the versions below to reproduce the current packaging workflow and check upstream security releases before redistributing.

Use a clean staging directory outside this source tree. These commands assume a Debian build host with Node.js 24, npm, Python 3, dpkg-deb, unzip, NSIS 3.11 with amd64-unicode support and desktop-file-utils. Set SRC to the absolute path of Storywell-Desktop.

Download the following official Electron v45.7.0 releases from https://github.com/electron/electron/releases/tag/v45.7.0 into that directory and verify their SHA-256 checksums against the release.

    12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d  electron-v45.7.0-linux-x64.zip
    911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82  electron-v45.7.0-win32-x64.zip

## Linux Mint

    unzip -q electron-v45.7.0-linux-x64.zip -d linux -x resources/default_app.asar
    mv linux/electron linux/storywell
    desktop-file-validate "$SRC/build/storywell.desktop"
    python3 "$SRC/build/stage.py" mint
    dpkg-deb --root-owner-group -Zxz -z5 --threads-max=2 -b mint storywell_1.1.0_amd64.deb

The Debian package includes Electron's sandbox helper with its required root ownership and permissions. The app uses the sandbox on normal launches.

## Windows

    unzip -q electron-v45.7.0-win32-x64.zip -d win -x resources/default_app.asar
    npm install --ignore-scripts resedit@2.0.3
    cp "$SRC/build/"{brand.mjs,storywell.ico,installer.nsi} .
    node brand.mjs
    python3 "$SRC/build/stage.py" win
    makensis installer.nsi
    python3 "$SRC/build/portable.py"

The Windows files are unsigned. The ZIP includes the entire program directory. The installer creates per-user shortcuts and registers an uninstaller. It leaves the user's writing folder intact.

## Checks

Run node tests/chapters.mjs and node tests/library.cjs at the source archive root. The desktop integration test uses Node.js and Playwright with a fresh temporary HOME and XDG_CONFIG_HOME, a virtual display and EXECUTABLE pointing to the unpacked Linux binary. Run it in a disposable test environment. The test profile uses an isolated launch with Chromium's sandbox disabled for container compatibility. The shipping app does not include test switches. The tests substitute predetermined paths for the system file dialogs and intercept external browser launches.
