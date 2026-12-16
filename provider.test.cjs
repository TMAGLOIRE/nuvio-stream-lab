const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const provider = require(path.join(root, manifest.scrapers[0].filename));
const mux = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720,CODECS="avc1.42e01e,mp4a.40.2"\n720.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=4000000,RESOLUTION=1920x1080\n1080.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=1280x720\n720b.m3u8';
const apple = '#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",LANGUAGE="fr",NAME="French, stereo",URI="fr.m3u8"\n#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",LANGUAGE="en",NAME="English",URI="en.m3u8"\n#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="s",LANGUAGE="en",NAME="English",URI="s.m3u8"\n#EXT-X-STREAM-INF:RESOLUTION=640x360,AUDIO="a",SUBTITLES="s"\n360.m3u8';
let calls=[];
const good = url => ({ok:true, text:()=>Promise.resolve(url.includes('apple.com') ? apple : mux)});
(async () => {
  assert.equal(manifest.version,'0.2.2');
  assert.equal(manifest.scrapers[0].version,manifest.version);
  assert.deepEqual(manifest.scrapers[0].supportedTypes,['movie']);
  global.fetch = url => { calls.push(url); return Promise.resolve(good(url)); };
  for(const id of [10378,'10378','tmdb:10378']) {
    const result = await provider.getStreams(id,'movie');
    assert.equal(result.length,3);
    assert.equal(new Set(result.map(s=>s.url)).size,3);
    assert.match(result[0].name,/HTTP OK/);
    assert.match(result[0].quality,/1080p\/720p/);
    assert.match(result[2].quality,/A:fr\/en · ST:en/);
    assert.match(result[2].title,/pas le film/);
    assert.deepEqual(result[1].subtitles.map(s=>s.language),['fr','en']);
    for (const s of result) assert.equal(new URL(s.url).protocol,'https:');
  }
  assert.equal(calls.length,6);
  for(const [id,type] of [[1,'movie'],[10378,'tv'],[10378,'series'],[null,'movie'],[10378,undefined]]) assert.deepEqual(await provider.getStreams(id,type),[]);
  assert.equal(calls.length,6);
  global.fetch = url => Promise.resolve(url.includes('apple.com') ? {ok:false,status:503} : good(url));
  let result = await provider.getStreams(10378,'movie');
  assert.match(result[0].name,/HTTP OK/); assert.match(result[2].name,/secours/);
  global.fetch = () => Promise.resolve({ok:true,text:()=>Promise.resolve('<html>error</html>')});
  result = await provider.getStreams(10378,'movie');
  assert.match(result[0].name,/secours/); assert.match(result[2].name,/secours/);
  global.fetch = () => Promise.reject(new Error('network offline'));
  result = await provider.getStreams(10378,'movie');
  assert.equal(result.length,3); assert.match(result[1].quality,/720p/);
  // Test QuickJS-like runtime without browser timers.
  const originalSetTimeout = global.setTimeout, originalClearTimeout = global.clearTimeout;
  global.setTimeout = undefined; global.clearTimeout = undefined;
  global.fetch = url => Promise.resolve(good(url));
  result = await provider.getStreams(10378,'movie');
  assert.match(result[1].quality,/sans timer JS/);
  assert.match(result[0].name,/HTTP OK · [0-9.]+s/);
  global.setTimeout = originalSetTimeout; global.clearTimeout = originalClearTimeout;
  // Simulate an unresolved fetch with an accelerated JS timer.
  global.setTimeout = (cb, ms) => originalSetTimeout(cb, Math.min(ms, 20));
  global.fetch = url => url.includes('apple.com') ? new Promise(()=>{}) : Promise.resolve(good(url));
  result = await provider.getStreams(10378,'movie');
  assert.match(result[0].name,/HTTP OK/); assert.match(result[2].name,/secours/);
  assert.match(result[1].name,/total JS/);
  global.setTimeout = originalSetTimeout;
  delete global.fetch;
  result = await provider.getStreams(10378,'movie');
  assert.equal(result.length,3); assert.match(result[0].name,/secours/);

  console.log('OK: manifest, filtering, HTTP, HLS metadata, external subtitles, independent fallback, malformed data, offline and missing fetch.');
})().catch(err=>{console.error(err);process.exitCode=1;});
