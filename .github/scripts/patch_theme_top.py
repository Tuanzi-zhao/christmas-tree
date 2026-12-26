import io, sys

PATH = '.xmas/mobile-fix.js'

OLD = """    var anchor=drawer.querySelector('#photo-order-settings');
    if(anchor&&anchor.nextSibling) drawer.insertBefore(box,anchor.nextSibling); else drawer.appendChild(box);"""

NEW = """    if(drawer.firstChild) drawer.insertBefore(box, drawer.firstChild); else drawer.appendChild(box);"""

def main():
    s = io.open(PATH, encoding='utf-8').read()
    if 'drawer.firstChild) drawer.insertBefore(box, drawer.firstChild' in s:
        print('already patched'); return 0
    if s.count(OLD) != 1:
        print('anchor count =', s.count(OLD)); return 1
    s = s.replace(OLD, NEW)
    io.open(PATH, 'w', encoding='utf-8').write(s)
    print('PATCH_OK size', len(s)); return 0

if __name__ == '__main__':
    sys.exit(main())
