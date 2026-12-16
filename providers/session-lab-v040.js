/* Local diagnostic with harmless markers only. No real credentials or remote auth. Big Buck Bunny: Blender Foundation, CC BY 3.0. */
function createSessionLab(env, clock) {
  var key='stream-lab.session-demo.v040';
  var marker='public-demo-only';
  var memoryCount=0;
  function storageCheck(name) {
    try {
      var store=env[name];
      if(!store||typeof store.getItem!=='function'||typeof store.setItem!=='function')return 'ABSENT';
      var previous=store.getItem(key);
      if(previous&&typeof previous.then==='function')return 'ASYNC NON TESTE';
      var value=JSON.stringify({marker:marker,count:1});
      var count=1;
      if(typeof previous==='string'){
        try{var parsed=JSON.parse(previous);if(parsed.marker===marker&&typeof parsed.count==='number'&&parsed.count>=1&&parsed.count<1000000)count=parsed.count+1;}catch(e){}
      }
      value=JSON.stringify({marker:marker,count:count});
      var write=store.setItem(key,value);
      if(write&&typeof write.then==='function'){write.catch(function(){});return 'ASYNC NON TESTE';}
      if(store.getItem(key)!==value)return 'ECHEC';
      return count===1?'INIT 1':'RELUE '+count;
    } catch(e){return 'ERREUR';}
  }
  function sessionCheck(now){
    var session={token:'fictitious-demo',expiresAt:now+1000};
    function expired(s,t){return t>=s.expiresAt;}
    if(expired(session,now)||!expired(session,now+1000))return 'ECHEC';
    var refreshed={token:'fictitious-demo-renewed',expiresAt:now+61000};
    return !expired(refreshed,now+1000)&&refreshed.token!==session.token?'SIM OK':'ECHEC';
  }
  function getStreams(tmdbId, mediaType){
    var id=String(tmdbId).trim();
    if(mediaType!=='movie'||(id!=='10378'&&id!=='tmdb:10378'))return Promise.resolve([]);
    var start=clock();
    memoryCount++;
    var local=storageCheck('localStorage'), session=storageCheck('sessionStorage');
    var expiry=sessionCheck(start);
    return Promise.resolve([{name:'Session Lab 0.4.0 | Local '+local+' | Session '+session,
      title:'Diagnostic local uniquement. Aucune connexion. Compteur mémoire '+memoryCount+' | Expiration et renouvellement simulés '+expiry,
      quality:'Memoire '+memoryCount+' · Exp/renouv '+expiry+' · '+((clock()-start)/1000).toFixed(2)+'s',
      url:'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'}]);
  }
  return {getStreams:getStreams};
}
var env = {};
try { if (typeof localStorage !== 'undefined') env.localStorage=localStorage; } catch(e) {}
try { if (typeof sessionStorage !== 'undefined') env.sessionStorage=sessionStorage; } catch(e) {}
module.exports=createSessionLab(env, function(){return Date.now();});
