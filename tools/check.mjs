// Ellenőrzés: képernyőképek (1440/390/320), vízszintes görgetés, képbetöltés, konzolhibák.
// Futtatás:  node tools/check.mjs <kimeneti-mappa> [oldal.html ...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PAGES = process.argv.slice(3).length ? process.argv.slice(3) : ['index.html', 'galeria.html', 'gyik.html', 'impresszum.html', 'adatkezeles.html', 'en/index.html', 'en/galeria.html', 'en/gyik.html', 'en/impresszum.html', 'en/adatkezeles.html'];
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (p.endsWith(path.sep) || (fs.existsSync(p) && fs.statSync(p).isDirectory())) p = path.join(p, 'index.html');
  fs.stat(p, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
}).listen(0);
const PORT = server.address().port;

const prof = path.join(OUT, '_prof-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=9333', `--user-data-dir=${prof}`, '--run-all-compositor-stages-before-draw', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9333/json')).json();
    const pg = list.find((t) => t.type === 'page');
    if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; }
  } catch {}
  await sleep(250);
}
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) logs.push('log ' + m.params.entry.level + ' ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

const report = [];
for (const page of PAGES) {
  for (const width of [1440, 860, 390, 320]) {
    for (const theme of ['light']) {
      logs.length = 0;
      await send('Emulation.setDeviceMetricsOverride', { width, height: width > 500 ? 900 : 780, deviceScaleFactor: 1, mobile: width < 500 });
      await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${page}` });
      await sleep(400);
            await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${page}` });
      await sleep(900);
      // lusta képek betöltése: végiggörgetés
      await evalJs(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0);await document.fonts.ready;await Promise.race([Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]);return 1})()`);
      await sleep(300);
      const info = await evalJs(`(()=>{const d=document.documentElement;
        const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&getComputedStyle(e).position!=='fixed'}).slice(0,5).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right));
        return {sw:d.scrollWidth,iw:innerWidth,h:d.scrollHeight,theme:d.getAttribute('data-theme')||'light',
        broken:[...document.images].filter(i=>i.offsetParent&&!i.naturalWidth).map(i=>i.src), imgs:document.images.length, over, galOverlap:[...document.querySelectorAll('.gal, .apt-media, .reviews__list')].flatMap(g=>{const r=[...g.children].map(e=>(e.querySelector('img')||e).getBoundingClientRect());const o=[];for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){const a=r[i],b=r[j];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)o.push(g.className+' '+i+'x'+j)}return o})}})()`);
      const h = Math.min(info.h, 16000);
      await send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 1, mobile: width < 500 });
      await sleep(500);
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = path.join(OUT, `${page.replace('.html', '').replace('/', '_')}-${width}-${theme}.png`);
      fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
      report.push({ page, width, theme: info.theme, hscroll: info.sw > info.iw, sw: info.sw, imgs: info.imgs, broken: info.broken, over: info.over, galOverlap: info.galOverlap, console: [...logs] });
    }
  }
}
// nyitott hamburgermenü 390 px-en
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
await sleep(1000);
const menu = await evalJs(`(()=>{document.querySelector('.menu-btn').click();const u=document.getElementById('nav-list');return {exp:document.querySelector('.menu-btn').getAttribute('aria-expanded'),vis:getComputedStyle(u).display}})()`);
await sleep(300);
fs.writeFileSync(path.join(OUT, 'index-390-menu.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
report.push({ menu });
// árkalkulátor
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
await sleep(1000);
const calcinfo = await evalJs(`(()=>{const r=[];const set=(apts,i,o)=>{document.querySelectorAll('[data-apt-on]').forEach(c=>{const n=c.dataset.aptOn;c.checked=n in apts;c.dispatchEvent(new Event('change',{bubbles:true}));if(n in apts){const v=apts[n];['ad','ch','in'].forEach((k,j)=>{const s=document.querySelector('[data-apt="'+n+'"][data-k="'+k+'"]');s.value=String(v[j]);s.dispatchEvent(new Event('change',{bubbles:true}))})}});
  document.getElementById('c-arrive').value=i;document.getElementById('c-depart').value=o;document.getElementById('c-depart').dispatchEvent(new Event('change',{bubbles:true}));
  r.push([JSON.stringify(apts),i,o,document.getElementById('c-total').textContent,document.getElementById('c-detail').textContent,document.getElementById('c-lines').textContent,document.getElementById('c-msg').textContent].join(' | '))};
  set({'Telihold':[2,0,0]},'2027-07-05','2027-07-07');set({'Holdfény':[4,0,0]},'2027-07-09','2027-07-12');set({'Holdfény':[2,2,1]},'2027-07-09','2027-07-12');set({'Telihold':[1,1,0]},'2027-07-05','2027-07-07');
  set({'Telihold':[4,0,0],'Félhold':[3,0,0],'Holdfény':[6,0,0]},'2027-07-09','2027-07-12');set({'Félhold':[1,0,1]},'2027-05-03','2027-05-06');
  set({'Telihold':[2,0,0],'Holdfény':[3,2,1]},'2027-06-10','2027-06-13');window.holdudvarOpenMail=function(){};document.getElementById('f-name').value='Teszt Elek';document.getElementById('f-email').value='teszt@example.com';document.getElementById('f-consent').checked=true;document.getElementById('f-message').value='Kisállattal érkeznénk.';document.getElementById('kalkulator').requestSubmit();r.push('MAIL: '+JSON.stringify(window.holdudvarLastMail));r.push('calc→mail: '+JSON.stringify(window.holdudvarCalc()));document.getElementById('kalkulator').requestSubmit();r.push('empty submit: '+document.getElementById('f-status').textContent+' | '+document.getElementById('f-name-err').textContent);document.querySelector('a.tlink[data-apt="Félhold"]').click();r.push('apt link → '+[...document.querySelectorAll('[data-apt-on]')].filter(c=>c.checked).map(c=>c.dataset.aptOn).join(','));r.push('telihold 3+3 → '+(()=>{const a=document.querySelector('[data-apt="Telihold"][data-k="ad"]'),b=document.querySelector('[data-apt="Telihold"][data-k="ch"]');a.value='3';a.dispatchEvent(new Event('change',{bubbles:true}));b.value='3';b.dispatchEvent(new Event('change',{bubbles:true}));return a.value+'+'+b.value})());r.push('holdfeny ch max: '+document.querySelector('[data-apt="Holdfény"][data-k="ch"]').options.length+' ad max: '+document.querySelector('[data-apt="Holdfény"][data-k="ad"]').options.length);
  document.getElementById('calc').scrollIntoView();scrollBy(0,-120);return r})()`);
await sleep(300);
fs.writeFileSync(path.join(OUT, 'index-1440-calc.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
report.push({ calcinfo });
// nagyító + nyelvváltó gomb 1440 px-en
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
await sleep(1000);
const lbinfo = await evalJs(`(async()=>{document.querySelector('[data-lb="felhold-etkezo"]').click();await new Promise(r=>setTimeout(r,200));
  document.querySelector('.lb__next').click();const im=document.querySelector('.lb__img');await new Promise(r=>{if(im.complete&&im.naturalWidth)r();else im.onload=r;setTimeout(r,3000)});
  return {open:document.getElementById('lightbox').open,cap:document.querySelector('.lb__cap').textContent,nw:im.naturalWidth,lang:document.documentElement.lang}})()`);
await sleep(300);
fs.writeFileSync(path.join(OUT, 'index-1440-lightbox.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
report.push({ lbinfo });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/en/` });
await sleep(800);
report.push({ lbEn: await evalJs(`(async()=>{document.querySelector('[data-lb="felhold-etkezo"]').click();await new Promise(r=>setTimeout(r,200));return {cap:document.querySelector('.lb__cap').textContent,lang:document.documentElement.lang,title:document.title}})()`) });
console.log(JSON.stringify(report, null, 1));
ws.close(); chrome.kill(); server.close();
setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(0); }, 800);
