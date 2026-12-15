"""Stage the app in the unpacked Electron runtime directories in the build folder."""
from pathlib import Path
import shutil, sys
source=Path(__file__).resolve().parent.parent
app=source/'app'
build=source/'build'
def stage(runtime):
    shutil.copytree(app,runtime/'resources/app',dirs_exist_ok=True)
    shutil.copyfile(source/'README.md',runtime/'Storywell-Guide.txt')
if sys.argv[1]=='win':
    stage(Path('win'))
    with open('remove-files.nsh','w') as f:
        for item in sorted(Path('win').rglob('*'),reverse=True):
            if item.name=='electron.exe': continue
            name=str(item.relative_to('win')).replace('/','\\')
            print('  '+('RMDir' if item.is_dir() else 'Delete')+' "$INSTDIR\\'+name+'"', file=f)
else:
    root=Path('mint')
    runtime=root/'opt/storywell'
    shutil.copytree('linux',runtime,dirs_exist_ok=True)
    stage(runtime)
    for dest,file in [('usr/share/applications/storywell.desktop',build/'storywell.desktop'),
                      ('usr/share/icons/hicolor/256x256/apps/storywell.png',app/'assets/storywell.png'),
                      ('usr/share/doc/storywell/README',source/'README.md'),
                      ('usr/share/doc/storywell/copyright',runtime/'LICENSE')]:
        (root/dest).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(file,root/dest)
    size=sum(p.stat().st_size for p in root.rglob('*') if p.is_file())//1024
    control=root/'DEBIAN'
    control.mkdir(exist_ok=True)
    (control/'control').write_text(f"""Package: storywell
Version: 1.0.0
Architecture: amd64
Section: editors
Priority: optional
Maintainer: Storywell Desktop <desktop@storywell.invalid>
Installed-Size: {size}
Depends: libc6 (>= 2.35), libgtk-3-0 | libgtk-3-0t64, libnotify4, libnss3, libnspr4, libxss1, libxtst6, libatspi2.0-0 | libatspi2.0-0t64, libx11-6, libxkbcommon0, libgbm1, libdrm2, libasound2 | libasound2t64, libsecret-1-0, xdg-utils, libstdc++6
Description: Creative writing workspace for outlining and drafting stories
 Organize scenes, clip character and setting cards, and write a draft.
 Includes local autosave and project backups, with Word and text export.
""")
    for path in [root,*root.rglob('*')]:
        path.chmod(0o755 if path.is_dir() or path.name in ['storywell','chrome_crashpad_handler'] else 0o644)
    (runtime/'chrome-sandbox').chmod(0o4755)
