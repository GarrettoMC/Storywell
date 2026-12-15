Storywell Desktop 1.0.0 brings Outline, Notes and Draft together in a standalone writing app. It includes 11 structures, scene-linked cards, local autosave, backup and restore, and Word and text export.

### Choose a download

- **Windows 10 x64** — Run `Storywell-Setup-1.0.0-x64.exe` for a per-user installation.
- **Windows without installation** — Extract `Storywell-Windows-x64.zip` and run `Storywell.exe` inside the extracted folder.
- **Linux Mint Cinnamon x64** — Install `storywell_1.0.0_amd64.deb`, then open Storywell from the Office menu.

The Windows files are unsigned. Compare your download with `SHA256SUMS.txt` to check file integrity.

### Bringing over existing projects

Export each project as a JSON backup from Brave or the mobile edition. Press **Ctrl+O** in Storywell Desktop to restore it. Keep the original until you have checked the restored project.

### Testing

The packaged Linux app passed writing, export and recovery checks on Debian. Native Linux Mint and Windows 10 testing is pending. The installer completed in Wine. Wine hit a startup error with both Storywell and the stock Electron runtime.
