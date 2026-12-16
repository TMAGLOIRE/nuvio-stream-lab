/* Public demonstration only. No account or real credentials. Big Buck Bunny: Blender Foundation, CC BY 3.0. */
function createDemoLab(readSettings, fetcher, startTimer, stopTimer, budget) {
  var CATALOG='https://raw.githubusercontent.com/TMAGLOIRE/nuvio-stream-lab/main/samples/catalog-v060.json';
  var AUTH='https://httpbingo.org/bearer';
  var TOKEN='stream-lab-public-demo';
  var HLS='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
  var MP4='https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4';
  var SAMPLE='https://raw.githubusercontent.com/TMAGLOIRE/nuvio-stream-lab/main/samples/';
  function onSettings(){
    return [
      {type:'header',label:'Lecture de démonstration'},
      {type:'info',label:'Flux publics uniquement. Aucun identifiant personnel. Authentification indépendante du catalogue.'},
      {type:'select',key:'format',label:'Format vidéo',defaultValue:'all',options:[{label:'Tous',value:'all'},{label:'HLS',value:'hls'},{label:'MP4',value:'mp4'}]},
      {type:'select',key:'subtitles',label:'Sous-titres externes de test',defaultValue:'all',options:[{label:'Tous',value:'all'},{label:'Français',value:'fr'},{label:'Anglais',value:'en'},{label:'Aucun',value:'none'}]},
      {type:'toggle',key:'simulateExpiry',label:'Simuler une session expirée',defaultValue:false,description:'Teste un refus HTTP 401 puis un nouvel essai avec un jeton public fictif.'}
    ];
  }
  function request(url,opts,check,deadline){
    return new Promise(function(resolve,reject){
      var left=deadline-Date.now();
      if(left<=0||typeof startTimer!=='function'||typeof stopTimer!=='function'||typeof fetcher!=='function'){reject(new Error('INDISPONIBLE'));return;}
      var done=false;
      function settle(fn,v){if(done)return;done=true;stopTimer(timer);fn(v);}
      var timer=startTimer(function(){settle(reject,new Error('TIMEOUT'));},left);
      Promise.resolve().then(function(){return fetcher(url,opts);}).then(check).then(function(v){settle(resolve,v);},function(e){settle(reject,e);});
    });
  }
  function readJson(r){
    if(r.status!==200)throw new Error('HTTP '+r.status);
    return r.text().then(JSON.parse);
  }
  function authCheck(expiry,deadline){
    function bearer(){
      return request(AUTH,{headers:{Authorization:'Bearer '+TOKEN}},readJson,deadline).then(function(x){
        if(!x||x.authenticated!==true||x.token!==TOKEN)throw new Error('MISMATCH');
        return expiry?'401 puis OK':'OK';
      });
    }
    var attempt=expiry?request(AUTH,{},function(r){if(r.status!==401)throw new Error('HTTP '+r.status);},deadline).then(bearer):bearer();
    return attempt.catch(function(){return 'ECHEC';});
  }
  function getStreams(tmdbId,mediaType){
    var id=String(tmdbId).trim();
    if(mediaType!=='movie'||(id!=='10378'&&id!=='tmdb:10378'))return Promise.resolve([]);
    var state={};
    try{state=readSettings()||{};}catch(e){}
    var format=['all','hls','mp4'].indexOf(state.format)>=0?state.format:'all';
    var subs=['all','fr','en','none'].indexOf(state.subtitles)>=0?state.subtitles:'all';
    var started=Date.now(),deadline=started+budget;
    var catalog=request(CATALOG,{},readJson,deadline).then(function(x){
      if(!x||x.tmdbId!==10378||!Array.isArray(x.sources))throw new Error('CATALOGUE INVALIDE');
      var rows=[];
      x.sources.forEach(function(s){
        if(!s||!(s.id==='hls'&&s.url===HLS||s.id==='mp4'&&s.url===MP4))return;
        if(rows.some(function(r){return r.id===s.id;}))return;
        rows.push({id:s.id,url:s.url});
      });
      return {rows:rows,status:'OK'};
    }).catch(function(){return {rows:[{id:'hls',url:HLS},{id:'mp4',url:MP4}],status:'SECOURS'};});
    return Promise.all([catalog,authCheck(state.simulateExpiry===true,deadline)]).then(function(results){
      var total=((Date.now()-started)/1000).toFixed(2);
      return results[0].rows.filter(function(s){return format==='all'||s.id===format;}).map(function(s){
        var mp4=s.id==='mp4';
        var stream={name:'Demo Lab 0.6.0 | '+s.id.toUpperCase()+' | API '+results[0].status,
          title:'Big Buck Bunny — '+(mp4?'extrait 10 s':'HLS adaptatif')+' | Auth test '+results[1]+' | '+total+'s',
          quality:(mp4?'720p':'Auto')+' · Auth '+results[1]+' · '+total+'s',
          url:s.url};
        if(mp4&&subs!=='none'){
          stream.subtitles=[];
          if(subs==='all'||subs==='fr')stream.subtitles.push({url:SAMPLE+'test-fr.vtt',language:'fr',name:'Français (test)'});
          if(subs==='all'||subs==='en')stream.subtitles.push({url:SAMPLE+'test-en.vtt',language:'en',name:'English (test)'});
        }
        return stream;
      });
    });
  }
  return {onSettings:onSettings,getStreams:getStreams};
}
module.exports=createDemoLab(function(){return typeof SCRAPER_SETTINGS==='undefined'?{}:SCRAPER_SETTINGS;},typeof fetch==='function'?fetch:undefined,typeof setTimeout==='function'?setTimeout:undefined,typeof clearTimeout==='function'?clearTimeout:undefined,5000);
