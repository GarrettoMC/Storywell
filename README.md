# Storywell Desktop

Write a story from the first scene outline to a finished manuscript. Storywell runs offline on a 64-bit Windows or Linux desktop and saves your work locally.

## Interactive writing walkthrough

Click **Tutorial** in the top bar, choose **Help → Interactive walkthrough**, or press **F2**. The 66 slides open inside Storywell’s main window. Choose **Back to writing** to practice, then reopen the tutorial to resume your lesson during the same session. **F1** opens quick help.

The opening slide includes the voice-over script and *The Silent Bell* practice project. Save the JSON file and press **Ctrl+O** in the editor to restore it as a separate project.

### Updating an existing Windows 1.1.0 installation

Close Storywell before updating. The [Windows update builder](Storywell-Desktop/build/Build-TutorialUpdate.ps1) produces an offline updater for the standard per-user installation. It verifies the application files and backs them up before applying changes.

For a manual update, choose **Code → Download ZIP**, extract the archive and open `Storywell-Desktop/app`. Copy `main.cjs`, `app.js`, `index.html`, `style.css` and `Storywell-Walkthrough.html` together to `%LOCALAPPDATA%\Programs\Storywell\resources\app`. For a portable copy, use the `resources\app` folder beside Storywell.exe. Keep a backup of the old application files and leave the Writing folder alone.

## Chapters in the 1.1.0 source

Choose **Projects → New project → Chapters** for numbered chapters with separate drafts, summaries and author’s notes. **Projects → Make a chaptered copy** preserves an existing project. Use **Split at cursor** in Draft to divide the manuscript. Export a chapter as text or save the full manuscript as Word or plain text.

The installers below are for 1.0.0. Chaptered projects require 1.1.0 or later. See the [desktop guide](Storywell-Desktop/README.md) and [build instructions](Storywell-Desktop/BUILD.md).

## Download version 1.0.0

Open **Releases** on this repository and choose one file from the release assets.

| Platform | File | Installation |
| --- | --- | --- |
| Windows 10 x64 | `Storywell-Setup-1.0.0-x64.exe` | Run the installer to add Start menu and desktop shortcuts. |
| Windows 10 x64, no installation | `Storywell-Windows-x64.zip` | Extract the whole folder and open `Storywell.exe` inside it. Keep the files together. |
| Linux Mint Cinnamon 21 or 22 x64 | `storywell_1.0.0_amd64.deb` | Open the package installer, install, then select **Menu → Office → Storywell**. |

The Windows builds are unsigned. [SHA-256 checksums](SHA256SUMS.txt) are available for all three downloads. GitHub’s automatic source archives contain code only.

![Storywell with the lighthouse story open, showing a scene outline and character, setting, dialogue and plot cards.](docs/desktop.png)

## Try it

1. **Outline** — Start with the editable lighthouse story or choose **Projects → New project** and choose a structure.
2. **Notes** — Give each card a category and clip it to a scene. Drag cards between scenes in the outline.
3. **Draft** — Drop a scene or note onto the Draft tab to append it. Inside the editor, drag a piece to a specific spot or click it to insert at the cursor.

## Keep your stories

Use **Ctrl+Shift+S** to save a JSON backup for a project. Use **Ctrl+O** to restore a separate copy, including backups made in the Brave and mobile editions. Store backups outside the application folder.

You can export a Word manuscript or plain text. Google Docs and Drive shortcuts open in your default browser. Paste a copied draft into Docs or upload a file to Drive. Storywell does not automatically synchronize your writing.

## Verification and development

The Linux package was extracted and the app tested on Debian with a virtual display. Native Mint testing is pending. The Windows installer completed under Wine. The app and unmodified Electron both encountered the same startup error in Wine. Native Windows 10 operation remains unverified.

- [User guide and keyboard shortcuts](Storywell-Desktop/README.md)
- [Build instructions](Storywell-Desktop/BUILD.md)
- [Local saving and recovery test](tests/library.cjs)
- [Desktop integration test](tests/desktop.cjs)

The desktop source is in `Storywell-Desktop/`. The earlier Brave data model in `Storywell/model.js` supplies the migration test. Bundled font and icon license notices are in [assets](Storywell-Desktop/app/assets/).
