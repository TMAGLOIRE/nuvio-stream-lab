/* Public playback tests only. No account or backend.
 * Big Buck Bunny © 2008 Blender Foundation, CC BY 3.0.
 * https://peach.blender.org/about/
 * Additional sample: Apple Developer HLS Bip Bop (test pattern only).
 */
var MUX = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
var MP4 = 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4';
var APPLE = 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8';
var SAMPLE_BASE = 'https://raw.githubusercontent.com/TMAGLOIRE/nuvio-stream-lab/main/samples/';

// HLS attribute values can contain commas inside quotes (e.g. CODECS, NAME).
function attributes(line) {
  var result = {};
  var re = /([A-Z0-9-]+)=(?:"([^"\r\n]*)"|([^,\r\n]*))/g;
  var m;
  while ((m = re.exec(line))) result[m[1]] = m[2] !== undefined ? m[2] : m[3].trim();
  return result;
}
function unique(values) {
  return values.filter(function (v, i) { return values.indexOf(v) === i; });
}
function parseHls(text) {
  if (typeof text !== 'string' || !/^\uFEFF?#EXTM3U(?:\r?\n|$)/.test(text.trim())) throw new Error('Invalid HLS');
  var heights = [], audio = [], subtitles = [], variants = 0;
  text.split(/\r?\n/).forEach(function (line) {
    line = line.trim();
    if (line.indexOf('#EXT-X-STREAM-INF:') === 0) {
      var info = attributes(line);
      var size = /^(\d+)x(\d+)$/i.exec(info.RESOLUTION || '');
      variants++;
      if (size) heights.push(Number(size[2]));
    } else if (line.indexOf('#EXT-X-MEDIA:') === 0) {
      var media = attributes(line);
      var lang = media.LANGUAGE || media.NAME || 'non indiquée';
      if (media.TYPE === 'AUDIO') audio.push(lang);
      if (media.TYPE === 'SUBTITLES') subtitles.push(lang);
    }
  });
  return { heights: unique(heights).sort(function(a,b){return b-a;}), audio: unique(audio), subtitles: unique(subtitles), variants: variants };
}
function inspect(url) {
  return Promise.resolve().then(function () {
    if (typeof fetch !== 'function') throw new Error('fetch unavailable');
    return fetch(url);
  }).then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.text();
  }).then(parseHls);
}
function briefLanguages(items) {
  return items.length ? items.slice(0, 5).join('/') + (items.length > 5 ? '/…' : '') : 'non listé';
}
function hlsStream(url, label, title, fallback) {
  return inspect(url).then(function (info) {
    var qualities = info.heights.map(function (h) { return h + 'p'; }).join('/');
    var audio = briefLanguages(info.audio), subs = briefLanguages(info.subtitles);
    return [{ name: 'Stream Lab | ' + label + ' HTTP OK',
      title: title + ' | Qualités : ' + (qualities || 'non listées') + ' | Audio : ' + audio + ' | ST : ' + subs,
      url: url, quality: 'Auto · ' + (qualities || 'non listé') + ' · A:' + audio + ' · ST:' + subs }];
  }).catch(function (error) {
    if (typeof console !== 'undefined' && console.log) console.log('[Stream Lab] ' + label + ': ' + String(error.message || error));
    return fallback ? [{ name: 'Stream Lab | ' + label + ' secours', title: title + ' | Analyse HTTP échouée', url: url, quality: 'Auto' }] : [];
  });
}
function getStreams(tmdbId, mediaType, season, episode) {
  var id = String(tmdbId).trim();
  if (mediaType !== 'movie' || (id !== '10378' && id !== 'tmdb:10378')) return Promise.resolve([]);
  return Promise.all([
    hlsStream(MUX, 'HLS', 'Big Buck Bunny — HLS adaptatif', true),
    hlsStream(APPLE, 'Audio/ST', 'Mire de test audio et sous-titres — pas le film', true)
  ]).then(function (results) {
    return results[0].concat([{
      name: 'Stream Lab | MP4 + ST FR/EN', title: 'Big Buck Bunny — extrait 10 s, sous-titres de diagnostic',
      url: MP4, quality: '720p', subtitles: [
        {url: SAMPLE_BASE + 'test-fr.vtt', language: 'fr', name: 'Français (test)'},
        {url: SAMPLE_BASE + 'test-en.vtt', language: 'en', name: 'English (test)'}
      ]
    }], results[1]);
  });
}
module.exports = { getStreams: getStreams };
