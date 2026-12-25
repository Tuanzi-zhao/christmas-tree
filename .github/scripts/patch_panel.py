import io, sys

JS = '.xmas/mobile-fix.js'
CSS = '.xmas/mobile-fix.css'

def rep(text, old, new, label):
    c = text.count(old)
    if c != 1:
        print('[FAIL] %s: count=%d' % (label, c)); sys.exit(1)
    return text.replace(old, new)

def main():
    js = io.open(JS, encoding='utf-8').read()
    css = io.open(CSS, encoding='utf-8').read()
    if 'xmas-photo-actions' in js and 'xmas-photo-actions' in css:
        print('already patched'); return 0

    old_upload = """  function injectUpload(){
    var drawer=document.getElementById('settings-drawer');
    var input=document.getElementById('photos');
    if(!drawer||!input) return;
    if(drawer.querySelector('.upload-in-drawer')) return;
    var lab=document.createElement('label');
    lab.className='upload-in-drawer';
    lab.setAttribute('for','photos');
    lab.textContent='＋ 放入我的照片';
    drawer.insertBefore(lab, drawer.firstChild);
  }"""
    new_upload = """  function injectUpload(){
    var drawer=document.getElementById('settings-drawer');
    var panel=document.getElementById('photo-order-settings');
    var input=document.getElementById('photos');
    if(!drawer||!panel||!input) return;
    if(panel.querySelector('.upload-in-drawer')) return;
    var list=panel.querySelector('#photo-order-list');
    var lab=document.createElement('label');
    lab.className='upload-in-drawer';
    lab.setAttribute('for','photos');
    lab.textContent='＋ 放入我的照片';
    var actions=document.createElement('div'); actions.className='xmas-photo-actions';
    if(list){ panel.insertBefore(lab,list); panel.insertBefore(actions,list); }
    else{ panel.appendChild(lab); panel.appendChild(actions); }
  }"""
    js = rep(js, old_upload, new_upload, 'injectUpload')

    old_anchor = "    var anchor=drawer.querySelector('.upload-in-drawer');"
    new_anchor = "    var anchor=drawer.querySelector('#photo-order-settings');"
    js = rep(js, old_anchor, new_anchor, 'themeAnchor')

    old_clear_head = """  function injectClearBtn(){
    var drawer=document.getElementById('settings-drawer');
    var anchor=document.querySelector('.upload-in-drawer');
    if(!drawer||!anchor) return;
    if(drawer.querySelector('.xmas-clear-photos')) return;
    var b=document.createElement('button');
    b.type='button';
    b.className='xmas-clear-photos';
    b.style.cssText='margin:6px 0 4px;padding:6px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';"""
    new_clear_head = """  function injectClearBtn(){
    var drawer=document.getElementById('settings-drawer');
    var panel=document.getElementById('photo-order-settings');
    var actions=panel&&panel.querySelector('.xmas-photo-actions');
    if(!drawer||!panel||!actions) return;
    if(panel.querySelector('.xmas-clear-photos')) return;
    var b=document.createElement('button');
    b.type='button';
    b.className='xmas-clear-photos';
    b.style.cssText='flex:1;margin:0;padding:8px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';"""
    js = rep(js, old_clear_head, new_clear_head, 'clearHead')

    old_clear_tail = "    if(anchor.parentNode) anchor.parentNode.insertBefore(b, anchor.nextSibling);"
    new_clear_tail = "    actions.appendChild(b);"
    js = rep(js, old_clear_tail, new_clear_tail, 'clearTail')

    old_sel = """  function ensureSelectedBtn(){
    var drawer=document.getElementById('settings-drawer');
    if(!drawer) return null;
    var b=drawer.querySelector('.xmas-delete-selected');
    if(b) return b;
    b=document.createElement('button');
    b.type='button'; b.className='xmas-delete-selected';
    b.style.cssText='margin:6px 0 4px;padding:6px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';
    var clear=drawer.querySelector('.xmas-clear-photos');
    if(clear&&clear.nextSibling) drawer.insertBefore(b,clear.nextSibling); else drawer.appendChild(b);"""
    new_sel = """  function ensureSelectedBtn(){
    var panel=document.getElementById('photo-order-settings');
    var actions=panel&&panel.querySelector('.xmas-photo-actions');
    if(!panel||!actions) return null;
    var b=actions.querySelector('.xmas-delete-selected');
    if(b) return b;
    b=document.createElement('button');
    b.type='button'; b.className='xmas-delete-selected';
    b.style.cssText='flex:1;margin:0;padding:8px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';
    actions.appendChild(b);"""
    js = rep(js, old_sel, new_sel, 'ensureSelectedBtn')

    io.open(JS, 'w', encoding='utf-8').write(js)

    old_css = ".upload-in-drawer:active{ transform: scale(.985); }"
    new_css = old_css + "\n.xmas-photo-actions{ display:flex; gap:8px; margin:2px 0 12px; }"
    css = rep(css, old_css, new_css, 'cssActions')
    io.open(CSS, 'w', encoding='utf-8').write(css)

    print('PATCH_OK js=%d css=%d' % (len(js), len(css))); return 0

if __name__ == '__main__':
    sys.exit(main())
