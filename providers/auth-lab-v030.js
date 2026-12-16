/* Public HTTP diagnostics only; never use real credentials here. Big Buck Bunny: Blender Foundation, CC BY 3.0. */
function createDiagnostic(fetcher, startTimer, stopTimer, budget) {
  var BASE = 'https://httpbingo.org';
  var VIDEO = 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
  var TOKEN = 'stream-lab-public-demo';
  var COOKIE = 'sl_demo=public-test';
  function request(path, options, check) {
    var start = Date.now();
    function result(label) { return {label:label, seconds:((Date.now()-start)/1000).toFixed(2)}; }
    if (typeof fetcher !== 'function') return Promise.resolve(result('NO FETCH'));
    if (typeof startTimer !== 'function' || typeof stopTimer !== 'function') return Promise.resolve(result('NO TIMER'));
    return new Promise(function(resolve) {
      var settled = false;
      function finish(label) {
        if (settled) return;
        settled = true;
        stopTimer(timer);
        resolve(result(label));
      }
      var timer = startTimer(function(){finish('TIMEOUT');},budget);
      Promise.resolve().then(function(){return fetcher(BASE+path,options);})
        .then(check).then(finish,function(){finish('ERR');});
    });
  }
  function json(r, check) {
    if (r.status !== 200) return Promise.resolve('HTTP '+r.status);
    return r.text().then(function(body){
      try { return check(JSON.parse(body)) ? 'OK' : 'MISMATCH'; }
      catch(e) { return 'BAD JSON'; }
    });
  }
  function getStreams(tmdbId, mediaType) {
    var id=String(tmdbId).trim();
    if(mediaType!=='movie'||(id!=='10378'&&id!=='tmdb:10378')) return Promise.resolve([]);
    var started=Date.now();
    return Promise.all([
      request('/bearer',{headers:{Authorization:'Bearer '+TOKEN}},function(r){
        return json(r,function(x){return x.authenticated===true&&x.token===TOKEN;});
      }),
      request('/bearer',{},function(r){return r.status===401?'401 OK':'HTTP '+r.status;}),
      request('/cookies',{headers:{Cookie:COOKIE}},function(r){
        return json(r,function(x){return (x.cookies||x).sl_demo==='public-test';});
      }),
      request('/post',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({test:'stream-lab'})},function(r){
        return json(r,function(x){var v=x.json;if(typeof v==='string'){try{v=JSON.parse(v);}catch(e){return false;}}return v&&v.test==='stream-lab';});
      })
    ]).then(function(r){
      var total=((Date.now()-started)/1000).toFixed(2);
      return [{name:'Auth Lab 0.3.0 | Bearer '+r[0].label+' · Refus '+r[1].label,
        title:'Diagnostic HTTP public | Bearer '+r[0].seconds+'s | Refus '+r[1].seconds+'s | Cookie '+r[2].seconds+'s | POST '+r[3].seconds+'s',
        quality:'Cookie '+r[2].label+' · POST '+r[3].label+' · total '+total+'s',
        url:VIDEO}];
    });
  }
  return {getStreams:getStreams};
}
module.exports = createDiagnostic(typeof fetch === 'function' ? fetch : undefined, typeof setTimeout === 'function' ? setTimeout : undefined, typeof clearTimeout === 'function' ? clearTimeout : undefined, 5000);
