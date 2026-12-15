from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
with ZipFile('Storywell-Windows-x64.zip','w',compression=ZIP_DEFLATED,compresslevel=5) as z:
    for f in sorted(Path('win').rglob('*')):
        if f.is_file() and f.name!='electron.exe':
            z.write(f,Path('Storywell')/f.relative_to('win'))
