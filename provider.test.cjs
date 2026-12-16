const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const provider = require(path.join(root, manifest.scrapers[0].filename));
(async () => {
  assert.equal(manifest.scrapers.length, 1);
  assert.deepEqual(manifest.scrapers[0].supportedTypes, ['movie']);
  for (const id of [10378, '10378', 'tmdb:10378']) {
    const result = await provider.getStreams(id, 'movie');
    assert.equal(result.length, 2);
    assert.equal(new Set(result.map(s => s.url)).size, 2);
    assert.ok(result[0].url.endsWith('.m3u8'));
    assert.ok(result[1].url.endsWith('.mp4'));
    for (const s of result) {
      assert.equal(new URL(s.url).protocol, 'https:');
      assert.ok(s.title && s.name && s.quality);
    }
  }
  for (const [id,type] of [[1,'movie'],[10378,'tv'],[10378,'series'],[null,'movie'],[10378,undefined]]) {
    assert.deepEqual(await provider.getStreams(id,type), []);
  }
  console.log('OK: manifeste, chargement, deux sources, filtrage des identifiants et types.');
})().catch(err => { console.error(err); process.exitCode = 1; });
