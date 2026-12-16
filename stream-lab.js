/* Stream Lab — public playback samples only.
 * Big Buck Bunny © 2008 Blender Foundation, CC BY 3.0.
 * No account, external dependencies or backend required.
 */
function getStreams(tmdbId, mediaType, season, episode) {
  var id = String(tmdbId).trim();
  if (mediaType !== 'movie' || (id !== '10378' && id !== 'tmdb:10378')) {
    return Promise.resolve([]);
  }
  return Promise.resolve([
    {
      name: 'Stream Lab | HLS',
      title: 'Big Buck Bunny — HLS adaptatif · Mux',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      quality: 'Auto'
    },
    {
      name: 'Stream Lab | MP4',
      title: 'Big Buck Bunny — MP4 720p · extrait 10 s',
      url: 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
      quality: '720p'
    }
  ]);
}
module.exports = { getStreams: getStreams };
