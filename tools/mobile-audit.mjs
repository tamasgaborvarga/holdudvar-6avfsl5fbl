// Mobil-audit: 320–768 px, érintési célok, kilógás, iOS-zoom (16 px alatti mezők), menü, nagyító, kalkulátor, szakaszonkénti képek.
// Futtatás:  node tools/mobile-audit.mjs <kimeneti-mappa>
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
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=9334', `--user-data-dir=${prof}`, '--run-all-compositor-stages-before-draw', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9334/json')).json();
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
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
const AUDIT = `(()=>{const vw=innerWidth,R=[];const vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('dialog:not([open]),[hidden],[lang]:not(:lang('+document.documentElement.lang+'))')};
const d=e=>{const c=(e.className&&e.className.baseVal===undefined?e.className:'')||'';return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(c?'.'+c.trim().split(/\\s+/).join('.'):'')+' "'+(e.textContent||e.value||e.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,30)+'"'};
const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return vis(e)&&r.right>vw+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('.gal,dialog')}).slice(0,8).map(d);
const small={};[...document.querySelectorAll('a[href],button,summary,select,input:not([type=hidden]),textarea')].filter(vis).forEach(e=>{let t=e;if(e.matches('input[type=checkbox],input[type=radio]'))t=e.closest('label')||e;const r=t.getBoundingClientRect();if(r.height<44||r.width<44){const inline=e.tagName==='A'&&e.closest('p,li,dd,td')&&!e.closest('nav');const k=(inline?'[inline] ':'')+d(e)+' '+Math.round(r.width)+'x'+Math.round(r.height);small[k]=(small[k]||0)+1}});
const zoom=[...document.querySelectorAll('input,select,textarea')].filter(vis).filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).map(e=>d(e)+' '+getComputedStyle(e).fontSize);
const clip=[...document.querySelectorAll('body *')].filter(e=>vis(e)&&e.scrollWidth>e.clientWidth+1&&['hidden','clip'].includes(getComputedStyle(e).overflowX)&&!e.closest('.ph,.gal,.map')&&e.children.length<4).slice(0,8).map(e=>d(e)+' '+e.scrollWidth+'>'+e.clientWidth);
const h=document.querySelector('.site-header').getBoundingClientRect();
return {vw,sw:document.documentElement.scrollWidth,over,small,zoom,clip,header:Math.round(h.height),page:document.documentElement.scrollHeight}})()`;
const rep = {};
for (const width of [320, 360, 375, 390, 393, 414, 430, 768]) {
  logs.length = 0;
  await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
  await sleep(900);
  await evalJs(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0);await document.fonts.ready;return 1})()`);
  rep[width] = await evalJs(AUDIT); rep[width].console = [...logs];
  if ([320, 390, 768].includes(width)) {
    const secs = await evalJs(`[...document.querySelectorAll('body > header, main > section, main > div, footer')].map((s,i)=>{const r=s.getBoundingClientRect();return {n:(s.id||s.className.split(' ')[0]||s.tagName)+'',y:Math.round(r.top+scrollY),h:Math.round(r.height)}})`);
    for (const [i, s] of secs.entries()) {
      for (let y = s.y, k = 0; y < s.y + s.h; y += 2400, k++) {
        const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width, height: Math.min(2400, s.y + s.h - y), scale: 1 } });
        fs.writeFileSync(path.join(OUT, `m${width}-${String(i).padStart(2, '0')}-${s.n}${k ? '-' + k : ''}.png`), Buffer.from(shot.result.data, 'base64'));
      }
    }
  }
}
// menü, nagyító, nyelvváltó 390 px-en
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
await sleep(1000);
rep.menu = await evalJs(`(async()=>{const b=document.querySelector('.menu-btn'),u=document.getElementById('nav-list');const w=ms=>new Promise(r=>setTimeout(r,ms));b.click();await w(350);const o={btn:b.getBoundingClientRect().toJSON(),open:b.getAttribute('aria-expanded'),items:[...u.querySelectorAll('a')].map(a=>Math.round(a.getBoundingClientRect().height)),bodyLock:getComputedStyle(document.body).overflow};return o})()`);
fs.writeFileSync(path.join(OUT, 'menu-open.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
rep.menu.afterLink = await evalJs(`(async()=>{document.querySelector('#nav-list a[href="#galeria"]').click();await new Promise(r=>setTimeout(r,600));return {open:document.querySelector('.menu-btn').getAttribute('aria-expanded'),y:Math.round(document.getElementById('galeria').getBoundingClientRect().top)}})()`);
rep.lb = await evalJs(`(async()=>{document.querySelector('[data-lb]').click();const w=ms=>new Promise(r=>setTimeout(r,ms));await w(400);const im=document.querySelector('.lb__img');await new Promise(r=>{if(im.complete&&im.naturalWidth)r();else im.onload=r;setTimeout(r,3000)});const g=s=>{const e=document.querySelector(s);return e?Object.fromEntries(Object.entries(e.getBoundingClientRect().toJSON()).map(([k,v])=>[k,Math.round(v)])):null};return {open:document.getElementById('lightbox').open,img:g('.lb__img'),prev:g('.lb__prev'),next:g('.lb__next'),close:g('.lb__close'),cap:g('.lb__cap'),num:document.querySelector('.lb__num').textContent}})()`);
fs.writeFileSync(path.join(OUT, 'lightbox.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
// húzás balra a képen
const L = rep.lb.img || { x: 50, y: 300, width: 300, height: 200 };
const cy = L.y + L.height / 2;
await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: cy }] });
for (const x of [260, 200, 140, 90]) await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: cy }] });
await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await sleep(400);
rep.lb.afterSwipe = await evalJs(`document.querySelector('.lb__num').textContent`);
console.log(JSON.stringify(rep, null, 1));
ws.close(); chrome.kill(); server.close();
setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(0); }, 800);
