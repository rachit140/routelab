"""Create a clean, standalone source archive without hosting metadata or secrets."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
with ZipFile(root/'dist/routelab-source.zip', 'w', ZIP_DEFLATED) as z:
    for name in ['README.md','LAUNCH_GUIDE.md','.gitignore']:
        z.write(root/name, 'routelab/'+name)
    for folder in ['dist','tests','scripts','.github']:
        for p in (root/folder).rglob('*'):
            if not p.is_file() or '__pycache__' in p.parts or p.suffix in {'.pyc','.zip'}:
                continue
            z.write(p, 'routelab/'+str(p.relative_to(root)))
print('Created dist/routelab-source.zip')
