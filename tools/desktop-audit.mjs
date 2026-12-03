// Asztali audit: 1280–1920 px, szakaszonkénti képek, túl széles bekezdések, tartalomszélesség.
// Futtatás:  node tools/desktop-audit.mjs <kimeneti-mappa>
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
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=9335', `--user-data-dir=${prof}`, '--run-all-compositor-stages-before-draw', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9335/json')).json();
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
const WIDTHS = (process.env.W || '1280,1440,1600,1920').split(',').map(Number);
const rep = {};
for (const width of WIDTHS) {
  logs.length = 0;
  await send('Emulation.setDeviceMetricsOverride', { width, height: Math.round(width * 0.5625), deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
  await sleep(900);
  await evalJs(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0);await document.fonts.ready;await Promise.race([Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]);return 1})()`);
  rep[width] = await evalJs(`(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&!e.closest('[lang]:not(:lang('+document.documentElement.lang+'))')};
    const wide=[...document.querySelectorAll('p,li,dd,blockquote')].filter(vis).map(e=>{const cs=getComputedStyle(e);const ch=e.getBoundingClientRect().width/(parseFloat(cs.fontSize)*0.5);return [e,ch]}).filter(([e,ch])=>ch>80&&e.textContent.trim().length>120).slice(0,6).map(([e,ch])=>e.tagName+'.'+e.className+' '+Math.round(ch)+'ch "'+e.textContent.trim().slice(0,40)+'"');
    const wraps=[...document.querySelectorAll('.wrap')].slice(0,1).map(e=>Math.round(e.getBoundingClientRect().width));
    const secs=[...document.querySelectorAll('main > section, main > div')].map(s=>(s.id||s.className.split(' ')[0])+':'+Math.round(s.getBoundingClientRect().height));
    const hero=document.querySelector('.hero');const hr=hero&&hero.getBoundingClientRect();
    return {wrap:wraps,wide,secs,hero:hr&&Math.round(hr.height),vh:innerHeight,sw:document.documentElement.scrollWidth,iw:innerWidth}})()`);
  rep[width].console = [...logs];
  if ((process.env.SHOTS || '1440,1920').split(',').map(Number).includes(width)) {
    const secs = await evalJs(`[...document.querySelectorAll('body > header, main > section, main > div, footer')].map((s,i)=>{const r=s.getBoundingClientRect();return {n:(s.id||s.className.split(' ')[0]||s.tagName)+'',y:Math.round(r.top+scrollY),h:Math.round(r.height)}})`);
    for (const [i, s] of secs.entries()) {
      for (let y = s.y, k = 0; y < s.y + s.h; y += 2000, k++) {
        const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width, height: Math.min(2000, s.y + s.h - y), scale: 1 } });
        fs.writeFileSync(path.join(OUT, `d${width}-${String(i).padStart(2, '0')}-${s.n}${k ? '-' + k : ''}.png`), Buffer.from(shot.result.data, 'base64'));
      }
    }
    // első képernyő
    await evalJs('scrollTo(0,0)'); await sleep(200);
    fs.writeFileSync(path.join(OUT, `d${width}-fold.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  }
}
console.log(JSON.stringify(rep, null, 1));
ws.close(); chrome.kill(); server.close();
setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(0); }, 800);
