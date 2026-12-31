"""Build the offline website and unpackable Chrome extension using the standard library."""
from pathlib import Path
from shutil import copytree, rmtree
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
output = root / 'dist'
site = output / 'site'
extension = output / 'extension'

for target in (site, extension):
    if target.exists():
        rmtree(target)
    copytree(root / 'app', target)

(site / '.nojekyll').touch()
copytree(root / 'extension', extension, dirs_exist_ok=True)
index = extension / 'index.html'
notice = '<p class="notice" id="notice" role="status" hidden></p>'
message = (
    '<p class="notice">Saved on this device only. Your Loblaws cart is separate. '
    '<a href="https://www.loblaws.ca/en?show-store=1">Open Loblaws</a></p>'
)
checkout = (
    '    <a class="checkout action primary" href="https://www.loblaws.ca/en/cartReview"\n'
    '       target="_blank" rel="noopener noreferrer">\n'
    '      Check out <svg aria-hidden="true"><use href="#arrow"/></svg>\n'
    '    </a>'
)
html = index.read_text(encoding='utf-8')
if notice not in html or '  </main>' not in html:
    raise ValueError('Missing extension insertion point')
html = html.replace(notice, message + '\n    ' + notice)
html = html.replace('  </main>', checkout + '\n  </main>')
index.write_text(html, encoding='utf-8')

with ZipFile(output / 'mom-shopping-list.zip', 'w', ZIP_DEFLATED) as archive:
    for path in sorted(extension.rglob('*')):
        if path.is_file():
            archive.write(path, path.relative_to(extension))
