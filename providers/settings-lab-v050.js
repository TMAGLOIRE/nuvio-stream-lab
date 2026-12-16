/* Local preference diagnostics only. Never enter real credentials. Big Buck Bunny: Blender Foundation, CC BY 3.0. */
function createSettingsLab(readSettings) {
  function onSettings() {
    return [
      {type:"header",label:"Diagnostic des paramètres natifs"},
      {type:"info",label:"Données fictives uniquement. Ne saisissez aucun mot de passe, cookie ou jeton."},
      {type:"text",key:"demoMarker",label:"Valeur de test",placeholder:"TEST-123",description:"Saisir TEST-123 ou TEST-456 uniquement."},
      {type:"select",key:"language",label:"Langue préférée",defaultValue:"auto",options:[{label:"Automatique",value:"auto"},{label:"VF",value:"fr"},{label:"VO",value:"vo"}]},
      {type:"select",key:"quality",label:"Qualité préférée",defaultValue:"auto",options:[{label:"Automatique",value:"auto"},{label:"720p",value:"720"},{label:"1080p",value:"1080"}]},
      {type:"toggle",key:"multi",label:"Sources multilingues",defaultValue:false}
    ];
  }
  function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
  function getStreams(tmdbId,mediaType){
    var id=String(tmdbId).trim();
    if(mediaType!=="movie"||(id!=="10378"&&id!=="tmdb:10378"))return Promise.resolve([]);
    var state, status;
    try{state=readSettings();status=state&&typeof state==="object"&&!Array.isArray(state)?"OK":"ABSENT";}catch(e){status="ERREUR";}
    if(status!=="OK")state={};
    var marker=own(state,"demoMarker")?(state.demoMarker==="TEST-123"?"TEST-123":state.demoMarker==="TEST-456"?"TEST-456":"INVALIDE"):"NON SAISI";
    var lang=["auto","fr","vo"].indexOf(state.language)>=0?state.language.toUpperCase():"DEFAUT";
    var quality=["auto","720","1080"].indexOf(state.quality)>=0?(state.quality==="auto"?"AUTO":state.quality+"p"):"DEFAUT";
    var multi=state.multi===true?"ON":state.multi===false?"OFF":"DEFAUT";
    return Promise.resolve([{name:"Settings Lab 0.5.0 | API "+status+" | "+marker,
      title:"Diagnostic des préférences locales. Aucune authentification. Aucune transmission réseau des paramètres.",
      quality:"Lang "+lang+" · Qual "+quality+" · MULTI "+multi,
      url:"https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"}]);
  }
  return {onSettings:onSettings,getStreams:getStreams};
}
module.exports=createSettingsLab(function(){return typeof SCRAPER_SETTINGS === 'undefined' ? undefined : SCRAPER_SETTINGS;});
