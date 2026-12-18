// node render.cjs <film> <out.mp4> [audio.wav]  -> renders apps-kit/films/<film>.html at 30 fps
const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => {
  const [film, out, audio] = process.argv.slice(2), fps = 30;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:8080/apps-kit/films/${film}.html`, { waitUntil: 'load' });
  await p.evaluate(() => window.FILM_READY);
  const dur = await p.evaluate(() => TL.duration());
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-'];
  if (audio) args.push('-i', audio);
  args.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
  if (audio) args.push('-c:a', 'aac', '-b:a', '160k', '-shortest');
  args.push(out);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur * fps);
  for (let f = 0; f < n; f++) {
    await p.evaluate((t) => { TL.seek(t, false); }, f / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log(film, 'frames', n, 'secs', dur.toFixed(1), errs.join('|') || 'ok'); await b.close();
})();
