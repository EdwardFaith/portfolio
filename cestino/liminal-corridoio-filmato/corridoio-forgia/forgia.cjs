/* Disegna il corridoio di liminal.exe fotogramma per fotogramma (shader.js) e ne fa il filmato che gira all'infinito.
   Uso, dalla cartella del sito, col sito servito su 127.0.0.1:8123 (servono playwright e ffmpeg):
     node tools/corridoio-forgia/forgia.cjs largo|alto  [cartella di lavoro] [da] [a]
   Si cammina a un metro al secondo; il giro e' di 16 metri (quattro porte) e l'ultimo secondo si scioglie nel primo.
   Il montaggio dei fotogrammi in liminal/corridoio-{largo,alto}.mp4 lo fa monta.sh */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [, , come = 'largo', dir = '/tmp/corridoio', da = '0', a = '408'] = process.argv, alto = come === 'alto', [W, H, F] = alto ? [864, 1536, 0.40] : [1920, 1080, 0.43];
  fs.mkdirSync(dir, { recursive: true });
  let src = fs.readFileSync(path.join(__dirname, 'shader.js'), 'utf8');
  src = src.replace('sin(cz * 3.1) * .018', 'sin(cz * 3.14159265) * .014').replace('sin(t * .23) * .012', 'sin(t * .39269908) * .012').replace('sin(t * .7)', 'sin(t * .78539816)')
    .replace('- .5) * .03; gl_Frag', '- .5) * .006; gl_Frag')
    .replace("alpha: false,", "alpha: false, preserveDrawingBuffer: true,")
    .replace('requestAnimationFrame(giro);\n    return {', 'window.__disegna = function (T, W, H, F) { cv.width = W; cv.height = H; g.viewport(0, 0, W, H); g.uniform2f(U.res, W, H); g.uniform2f(U.occhi, 0, 0); g.uniform1f(U.t, T + 3); g.uniform1f(U.cz, T + 8); g.uniform1f(U.luce, 1.12); g.uniform1f(U.fuga, F); g.uniform1f(U.lato, 0); g.uniform1f(U.corsa, 0); g.uniform3f(U.fig, 0, 0, 0); g.uniform1f(U.mostra, 1); g.uniform4f(U.qs, 1, 1, 0, 0); g.uniform3f(U.qc, 0, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3); return cv.toDataURL("image/jpeg", 0.96); }; window.__pronto = function () { return !!IM[1]; };\n    return {');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  await p.goto('http://127.0.0.1:8123/robots.txt'); await p.evaluate(src);
  await p.evaluate(() => LiminalCorridoio.monta(document.body).appendi('/')); await p.waitForFunction(() => window.__pronto());
  for (let i = +da; i < +a; i++) { const u = await p.evaluate(v => window.__disegna(...v), [i / 24, W, H, F]); fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
