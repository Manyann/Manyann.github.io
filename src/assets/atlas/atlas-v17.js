'use strict';
const $=id=>document.getElementById(id);
const readOnly=window.ATLAS_READ_ONLY===true;
const online=!readOnly&&window.parent!==window;
let state=structuredClone(window.ATLAS_INITIAL),mj=false,path=['world'],levelId=null,selected=null,action=null;
let destination=null,tripOpen=true;
let zoom=1,fitScale=1,tx=0,ty=0,w=2048,h=1229,loaded=false,request=0,uploadFor=null;
const viewport=$('viewport'),scene=$('scene'),img=$('mapImage'),hotspotLayer=$('hotspots');
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const maps=()=>state.maps, groupId=()=>path.at(-1), activeId=()=>levelId||groupId(), mapNow=()=>maps()[activeId()];
const mapPublic=id=>!!maps()[id]&&(id==='world'||!maps()[id].hidden);
const mapAccessible=id=>!!maps()[id]&&(mj||mapPublic(id));
const placePublic=p=>!p.hidden&&(!p.child||mapPublic(p.child));
const places=()=>mapNow().places.filter(p=>mj||placePublic(p));
const childFor=p=>p.child&&mapAccessible(p.child)&&(mj||!p.hideLink)?p.child:null;
const publicLevels=id=>(maps()[id]?.levels||[]).filter(mapPublic);
function publicFacts(p){
 const child=p.child&&!p.hideLink&&mapPublic(p.child)?maps()[p.child]:null;
 return (p.facts||[]).filter(f=>!f.hidden).flatMap(f=>{
  // Only derive an automatic plan count; never disclose the original total.
  if(f.label==='Plans'&&/^\d+\s+niveaux?$/i.test(f.value)&&p.child){
   if(!child)return [];
   const n=1+publicLevels(p.child).length;return [{...f,value:n===1?'1 niveau':n+' niveaux'}];
  }
  return [f];
 });
}
const imgPath=m=>m.image;
const imageRequests=new Map();
function rememberImage(ref,job){imageRequests.delete(ref);imageRequests.set(ref,job);while(imageRequests.size>16)imageRequests.delete(imageRequests.keys().next().value);return job}
async function resolveImage(src){
 if(!src.startsWith('atlas-fs:'))return src;
 if(imageRequests.has(src))return rememberImage(src,imageRequests.get(src));
 const job=rpc('image',src).catch(e=>{if(imageRequests.get(src)===job)imageRequests.delete(src);throw e});
 return rememberImage(src,job);
}
function displayImage(el,m){resolveImage(m.image).then(src=>{el.src=src}).catch(()=>{el.alt='Image indisponible'})}
async function compressedImage(file){
 const bmp=await createImageBitmap(file);
 const scale=Math.min(1,3072/Math.max(bmp.width,bmp.height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));
 canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.88));
 if(!blob||blob.size>5*1024*1024)throw Error('Image trop lourde après compression.');
 return fileData(blob);
}
const textEl=(tag,txt,cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=txt;return e};
function button(label,fn,secondary=false){const b=textEl('button',label,secondary?'secondary':'');b.type='button';b.onclick=fn;return b}
function addFact(box,label,value){let row=textEl('div','','fact');row.append(textEl('span',label),textEl('strong',value));box.append(row)}
function addField(parent,label,value,change,{multiline=false,placeholder='',type='text'}={}){
 const wrap=textEl('div','','form-field'),lab=textEl('label',label),input=document.createElement(multiline?'textarea':'input');input.id=uid();lab.htmlFor=input.id;if(!multiline)input.type=type;input.value=value??'';input.placeholder=placeholder;input.addEventListener('input',()=>change(input.value));wrap.append(lab,input);parent.append(wrap);return input;
}
function check(parent,label,value,onChange){const l=textEl('label','','editor-check'),input=document.createElement('input');input.type='checkbox';input.checked=!!value;input.onchange=()=>onChange(input.checked);l.append(input,document.createTextNode(label));parent.append(l);return input}
function fileData(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})}
function imageValid(url){return new Promise(resolve=>{const test=new Image();test.onload=()=>resolve(test.naturalWidth>0);test.onerror=()=>resolve(false);test.src=url})}
const dbPromise=(readOnly||online)?Promise.resolve(null):new Promise(resolve=>{try{const req=indexedDB.open('jdr-atlas-editor-v1',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('editor'))req.result.createObjectStore('editor')};req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result)};req.onerror=()=>resolve(null);req.onblocked=()=>resolve(null)}catch{resolve(null)}});
async function dbGet(store,key){const db=await dbPromise;if(!db)return undefined;return new Promise(resolve=>{const r=db.transaction(store).objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(undefined)})}
let saveTimer,saveQueue=Promise.resolve(),revision=0;
let remoteRevision=0, baseline='', readyOnline=false, pendingSave=0, remotePending=null, blocked=false;
let nextClose=null, requestCounter=0;
const calls=new Map();
function rpc(method,...args){
 return new Promise((resolve,reject)=>{
  const id=++requestCounter,timeout=setTimeout(()=>{calls.delete(id);reject(Error('Connexion au site indisponible.'))},method==='ready'?1500:120000);
  calls.set(id,{resolve,reject,timeout});window.parent.postMessage({atlasRequest:true,id,method,args},location.origin);
 });
}
function syncStatus(message){$('saveStatus').textContent=message;if($('onlineStatus'))$('onlineStatus').textContent=message}
function applyRemote(v){
 if(!v||(readyOnline&&(v.cached||v.revision<remoteRevision)))return;
 if(v.revision===remoteRevision&&(readyOnline||(v.cached&&baseline)))return;
 if(readyOnline&&(pendingSave||saveTimer)){remotePending=v;return}
 try{
  const fresh=v.state?safeState(v.state):structuredClone(window.ATLAS_INITIAL);
  const oldMap=mapNow(),oldImage=oldMap?.image,oldId=activeId(),selectedId=selected?.id,previousTrip=visibleTrip(),previousParty=groupPosition();
  state=fresh;remoteRevision=v.revision;baseline=JSON.stringify(state);readyOnline=!v.cached;$('modeBtn').disabled=!!v.cached;
  // Conserver le niveau, la fiche et le zoom lorsque le changement ne touche pas à l'image.
  path=path.filter(id=>maps()[id]);if(!path.length||path[0]!=='world')path=['world'];
  if(levelId&&(!maps()[levelId]||!maps()[groupId()].levels?.includes(levelId)))levelId=null;
  if(!mj&&(!mapAccessible(activeId())||path.some(id=>!mapAccessible(id)))){world()}
  else if(oldId!==activeId()||oldImage!==mapNow().image||!loaded){navigate()}
  else{
   selected=places().find(p=>p.id===selectedId)||null;renderCrumbs();renderHotspots();renderPanel();renderJourney();renderTripPanel();renderTerrain();syncToolbar();
   if(previousTrip&&visibleTrip()&&previousParty&&state.party&&worldMap()){
    const pin=$('journeyLayer').querySelector('.party-pin');if(pin?.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)pin.animate([{left:previousParty.x*100+'%',top:previousParty.y*100+'%'},{left:state.party.x*100+'%',top:state.party.y*100+'%'}],{duration:500,easing:'linear'});
   }
  }
  syncStatus(v.cached?'Cache local — en attente de synchronisation':'Synchronisé');if($('levelsDialog').open)renderLevelsManager();
 }catch(e){syncStatus('Données en ligne incompatibles : '+e.message)}
}
window.addEventListener('message',e=>{
 if(!online||e.origin!==location.origin||e.source!==window.parent||!e.data?.atlasBridge)return;
 const m=e.data;if(m.event==='state'){applyRemote(m.value);return}
 if(m.event==='game'){if(selected){const d=$('detail');d.querySelector('.city-integration')?.remove();appendCityIntegration(d,selected)}return}
 if(m.event==='error'){syncStatus('Connexion Firestore : '+m.error);return}
 const c=calls.get(m.id);if(!c)return;clearTimeout(c.timeout);calls.delete(m.id);m.error?c.reject(Error(m.error)):c.resolve(m.value);
});
async function connectOnline(){
 $('modeBtn').disabled=true;world();syncStatus('Connexion…');
 for(let i=0;i<15&&!readyOnline;i++){
  try{const v=await rpc('ready');if(v)applyRemote(v)}catch{}
  if(!readyOnline)await new Promise(r=>setTimeout(r,1000));
 }
 if(!readyOnline)syncStatus('Hors connexion — édition indisponible (dernière carte connue)');
}
function onlineSave(){
 if(!readyOnline||blocked)return Promise.resolve(false);
 clearTimeout(saveTimer);saveTimer=null;
 const snapshot=structuredClone(state),closeId=nextClose;nextClose=null;
 if(!closeId&&JSON.stringify(snapshot)===baseline&&!pendingSave)return Promise.resolve(true);
 pendingSave++;syncStatus('Enregistrement en ligne…');
 const job=saveQueue.then(async()=>{
  if(blocked)throw Error('Recharge nécessaire.');
  const out=await rpc('save',snapshot,remoteRevision,closeId);
  remoteRevision=out.revision;
  for(const [id,m] of Object.entries(out.state.maps)){
   if(state.maps[id]?.image===snapshot.maps[id]?.image&&m.image!==snapshot.maps[id].image){rememberImage(m.image,Promise.resolve(snapshot.maps[id].image));state.maps[id].image=m.image}
  }
  baseline=JSON.stringify(out.state);syncStatus('Synchronisé');return true;
 }).catch(e=>{blocked=true;syncStatus('Non enregistré — '+e.message+' Exporte une sauvegarde puis recharge.');return false}).finally(()=>{
  pendingSave--;if(!pendingSave&&remotePending){const r=remotePending;remotePending=null;if(!blocked&&r.revision>remoteRevision)applyRemote(r)}
 });
 saveQueue=job;return job;
}

function saveSoon(){if(readOnly||online&&!readyOnline)return;$('saveStatus').textContent='Enregistrement…';clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveTimer=null;saveNow()},online?350:150)}
function saveNow(){if(online)return onlineSave();if(readOnly)return Promise.resolve();clearTimeout(saveTimer);const snapshot=structuredClone(state),rev=++revision;saveQueue=saveQueue.then(async()=>{const db=await dbPromise;if(!db)throw Error('Stockage indisponible');await new Promise((resolve,reject)=>{const t=db.transaction('editor','readwrite');t.objectStore('editor').put(snapshot,'state');t.oncomplete=resolve;t.onerror=t.onabort=reject});if(rev===revision)$('saveStatus').textContent='Enregistré'}).catch(()=>{$('saveStatus').textContent='Non enregistré — exporte une sauvegarde'});return saveQueue}
function mutate(){saveSoon();if(worldMap()&&destination?.markerId){const p=mapNow().places.find(p=>p.id===destination.markerId);if(p)setDestination(p,p.name);else clearDistance()}renderHotspots();renderList();syncToolbar()}
// Distances à vol d’oiseau sur la carte monde d’origine (2048 × 1229).
// Référence figée pour éviter qu’un déplacement de marqueur modifie l’échelle.
const referenceDistance=Math.hypot((648-415)/1800*2048,(601-641)/1080*1229);
function validPoint(p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1}
function distanceKm(a,b){return 60*Math.hypot((b.x-a.x)*2048,(b.y-a.y)*1229)/referenceDistance}
function formatDistance(km){return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:km<10?1:0}).format(km)+' km'}
function worldMap(){return activeId()==='world'}
function groupPosition(){return validPoint(state.party)?state.party:null}
// Grille de terrain : 180 colonnes × 108 lignes, alignée sur la carte monde d’origine.
const TERRAIN_W=180,TERRAIN_H=108,TERRAIN_COUNT=TERRAIN_W*TERRAIN_H;
const TERRAIN_TYPES=[
 {name:'Plaine / gomme',color:'#91bd71',cost:1},
 {name:'Route',color:'#b98746',cost:.75},
 {name:'Forêt',color:'#24623b',cost:1.5},
 {name:'Marais',color:'#999441',cost:2},
 {name:'Montagne',color:'#808080',cost:3},
 {name:'Mer',color:'#3d83cc',cost:2.5},
 {name:'Pont / col',color:'#a78bfa',cost:1}
];
let terrainOpen=false,terrainBrush=4,terrainChoice=4,terrainPointer=null,terrainLast=null,terrainUndo=null,routeMode='direct';
function readTerrain(value){
 const cells=new Array(TERRAIN_COUNT).fill(0),costs=TERRAIN_TYPES.map(t=>t.cost);
 if(value?.cells&&Array.isArray(value.cells)&&value.cells.length===TERRAIN_COUNT)for(let i=0;i<TERRAIN_COUNT;i++){let v=value.cells[i];if(Number.isInteger(v)&&v>=0&&v<TERRAIN_TYPES.length)cells[i]=v}
 if(Array.isArray(value?.costs))for(let i=0;i<costs.length;i++){let c=value.costs[i];if(Number.isFinite(c)&&c>=.25&&c<=10)costs[i]=c}
 return {cells,costs}
}
function terrainData(){if(!state.terrain)state.terrain=readTerrain(null);return state.terrain}
function gridCell(p){return Math.min(TERRAIN_H-1,Math.max(0,Math.floor(p.y*TERRAIN_H)))*TERRAIN_W+Math.min(TERRAIN_W-1,Math.max(0,Math.floor(p.x*TERRAIN_W)))}
function gridCenter(i){return {x:(i%TERRAIN_W+.5)/TERRAIN_W,y:(Math.floor(i/TERRAIN_W)+.5)/TERRAIN_H}}
function cellCost(i,terrain){return terrain.costs[terrain.cells[i]]}
// Split a segment at every crossed cell boundary; use the midpoint to determine terrain.
function segmentParts(a,b,terrain){
 const dx=b.x-a.x,dy=b.y-a.y,ts=[0,1];
 if(dx!==0){let l=Math.floor(Math.min(a.x,b.x)*TERRAIN_W)+1,r=Math.ceil(Math.max(a.x,b.x)*TERRAIN_W);for(let i=l;i<r;i++){let t=(i/TERRAIN_W-a.x)/dx;if(t>1e-10&&t<1-1e-10)ts.push(t)}}
 if(dy!==0){let l=Math.floor(Math.min(a.y,b.y)*TERRAIN_H)+1,r=Math.ceil(Math.max(a.y,b.y)*TERRAIN_H);for(let i=l;i<r;i++){let t=(i/TERRAIN_H-a.y)/dy;if(t>1e-10&&t<1-1e-10)ts.push(t)}}
 ts.sort((x,y)=>x-y);let result=[];
 for(let i=1;i<ts.length;i++){const lo=ts[i-1],hi=ts[i];if(hi-lo<1e-10)continue;const mid=(lo+hi)/2,km=distanceKm(a,b)*(hi-lo),pt={x:a.x+dx*hi,y:a.y+dy*hi};result.push({...pt,km,cost:km*cellCost(gridCell({x:a.x+dx*mid,y:a.y+dy*mid}),terrain)})}return result
}
function fullRoute(vertices,terrain){
 const pts=[{x:vertices[0].x,y:vertices[0].y,km:0,cost:0}];let km=0,cost=0;
 for(let i=1;i<vertices.length;i++)for(const p of segmentParts(vertices[i-1],vertices[i],terrain)){km+=p.km;cost+=p.cost;if(p.km>1e-10)pts.push({x:p.x,y:p.y,km,cost})}
 return pts
}
function planRoute(a,b,mode='direct'){
 const terrain=terrainData(),direct=fullRoute([a,b],terrain);
 if(mode!=='auto')return direct;
 // All cells are traversable; A* minimizes weighted movement cost, using an admissible heuristic.
 const start=gridCell(a),goal=gridCell(b);if(start===goal)return direct;
 const minCost=Math.min(...terrain.costs),g=new Float64Array(TERRAIN_COUNT).fill(Infinity),prev=new Int32Array(TERRAIN_COUNT).fill(-1),heap=[];
 function push(n,f){let i=heap.length;heap.push({n,f});while(i>0){const p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p}heap[i]={n,f}}
 function pop(){const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c}heap[i]=last}return top}
 const target=gridCenter(goal),heuristic=i=>distanceKm(gridCenter(i),target)*minCost;g[start]=0;push(start,heuristic(start));
 const dirs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
 const horizontal=distanceKm({x:0,y:0},{x:1/TERRAIN_W,y:0}),vertical=distanceKm({x:0,y:0},{x:0,y:1/TERRAIN_H});
 while(heap.length){const {n,f}=pop();if(f>g[n]+heuristic(n)+1e-7)continue;if(n===goal)break;const x=n%TERRAIN_W,y=Math.floor(n/TERRAIN_W);
  for(const [dx,dy] of dirs){const nx=x+dx,ny=y+dy;if(nx<0||nx>=TERRAIN_W||ny<0||ny>=TERRAIN_H)continue;const k=ny*TERRAIN_W+nx,weight=(cellCost(n,terrain)+cellCost(k,terrain))/2,step=Math.hypot(dx*horizontal,dy*vertical)*weight,next=g[n]+step;if(next+1e-9<g[k]){g[k]=next;prev[k]=n;push(k,next+heuristic(k))}}
 }
 if(prev[goal]<0)return direct;
 const ids=[];for(let i=goal;i>=0;i=prev[i]){ids.push(i);if(i===start)break}ids.reverse();
 const route=fullRoute([a,...ids.map(gridCenter),b],terrain);
 // Prefer a straight route whenever it costs no more than the grid approximation.
 return route.at(-1).cost+1e-7<direct.at(-1).cost?route:direct;
}
function validatedRoute(path){
 if(!Array.isArray(path)||path.length<2||path.length>80000||path.some(p=>!validPoint(p)||!Number.isFinite(p.km)||!Number.isFinite(p.cost)||p.km<0||p.cost<0))return null;
 if(path[0].cost!==0||path[0].km!==0||path.at(-1).cost<=0)return null;
 for(let i=1;i<path.length;i++)if(path[i].km<path[i-1].km||path[i].cost<path[i-1].cost)return null;
 return path.map(p=>({x:p.x,y:p.y,km:p.km,cost:p.cost}))
}
function travelCost(route){return Math.max(1,Math.ceil(route.at(-1).cost-1e-7))}
function positionAt(route,effort){
 if(effort>=route.at(-1).cost)return {...route.at(-1)};
 if(effort<=0)return {...route[0]};let lo=1,hi=route.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(route[mid].cost<effort)lo=mid+1;else hi=mid}
 const a=route[lo-1],b=route[lo],ratio=(effort-a.cost)/(b.cost-a.cost||1);return {x:a.x+(b.x-a.x)*ratio,y:a.y+(b.y-a.y)*ratio,km:a.km+(b.km-a.km)*ratio,cost:effort}
}
function tripRoute(t){return t.route||[{...t.start,km:0,cost:0},{...t.end,km:distanceKm(t.start,t.end),cost:t.totalKm}]}
function routeEffort(t){return Math.min(tripDone(t),tripRoute(t).at(-1).cost)}
function renderTerrain(){
 const show=mj&&worldMap()&&terrainOpen,canvas=$('terrainCanvas');canvas.hidden=!show;$('terrainPanel').hidden=!show;$('terrainBtn').hidden=!mj||!worldMap();$('terrainBtn').classList.toggle('active',show);
 $('paintBtn').classList.toggle('active',action==='terrain');$('panBtn').classList.toggle('active',action!=='terrain');$('undoTerrain').disabled=!terrainUndo;
 if(!show)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,TERRAIN_W,TERRAIN_H);const data=terrainData();
 for(let i=0;i<TERRAIN_COUNT;i++){const type=data.cells[i];if(type===0)continue;ctx.fillStyle=TERRAIN_TYPES[type].color;ctx.fillRect(i%TERRAIN_W,Math.floor(i/TERRAIN_W),1,1)}
}
function populateTerrainControls(){
 const body=$('terrainChoices');body.replaceChildren();let data=terrainData();TERRAIN_TYPES.forEach((type,i)=>{const row=textEl('div','','terrain-row'),item=button(type.name,()=>{terrainChoice=i;populateTerrainControls();setAction('terrain')},true);item.classList.toggle('chosen',terrainChoice===i);item.style.borderLeftColor=type.color;item.setAttribute('aria-pressed',String(terrainChoice===i));const coeff=document.createElement('input');coeff.type='number';coeff.min='.25';coeff.max='10';coeff.step='.25';coeff.value=data.costs[i];coeff.setAttribute('aria-label','Coefficient '+type.name);coeff.onchange=()=>{const v=Number(coeff.value);if(!Number.isFinite(v)||v<.25||v>10){coeff.value=data.costs[i];return}data.costs[i]=v;saveSoon();refreshRoutePreview()};row.append(item,coeff,textEl('span','×'));body.append(row)})
}
function paintAt(p){
 if(!p)return;const data=terrainData(),cx=p.x*TERRAIN_W,cy=p.y*TERRAIN_H,r=Math.max(.5,terrainBrush/2);data.cells[gridCell(p)]=terrainChoice;
 for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(TERRAIN_H,Math.ceil(cy+r));y++)for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(TERRAIN_W,Math.ceil(cx+r));x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=r)data.cells[y*TERRAIN_W+x]=terrainChoice;
}
function paintStroke(p){if(!p)return;if(terrainLast){const steps=Math.max(1,Math.ceil(Math.hypot((p.x-terrainLast.x)*TERRAIN_W,(p.y-terrainLast.y)*TERRAIN_H)*2));for(let s=1;s<=steps;s++)paintAt({x:terrainLast.x+(p.x-terrainLast.x)*s/steps,y:terrainLast.y+(p.y-terrainLast.y)*s/steps})}else paintAt(p);terrainLast=p;renderTerrain()}
function refreshRoutePreview(){if(destination&&worldMap()&&groupPosition()&&mj){destination.route=planRoute(groupPosition(),destination,routeMode);renderJourney()}}
// Un déplacement conserve son itinéraire et son coût au moment du départ.
function readTrip(t){
 if(!t||!validPoint(t.start)||!validPoint(t.end)||!Number.isInteger(t.totalKm)||t.totalKm<1||t.totalKm>10000||!Array.isArray(t.rolls)||t.rolls.length>10000||t.rolls.some(n=>!Number.isInteger(n)||n<1||n>20))return null;
 return {id:typeof t.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(t.id)?t.id:null,participants:Array.isArray(t.participants)?t.participants.filter(p=>p&&typeof p.id==='string'&&typeof p.nom==='string').map(p=>({id:p.id,nom:p.nom})):[],start:{x:t.start.x,y:t.start.y},end:{x:t.end.x,y:t.end.y},totalKm:t.totalKm,rolls:[...t.rolls],name:String(t.name||'Destination'),markerId:typeof t.markerId==='string'?t.markerId:null,route:validatedRoute(t.route),mode:t.mode==='auto'?'auto':'direct'};
}
function activeTrip(){return state.trip||null}
function visibleTrip(publicOnly=!mj){const t=activeTrip();if(!t)return null;if(publicOnly&&t.markerId){const p=maps().world.places.find(p=>p.id===t.markerId);if(!p||!placePublic(p))return null}return t}
function tripName(t){return t.markerId?(maps().world.places.find(p=>p.id===t.markerId)?.name||t.name):t.name}
function tripDone(t){return Math.min(t.totalKm,t.rolls.reduce((sum,n)=>sum+n,0))}
function tripPoint(t){const p=positionAt(tripRoute(t),routeEffort(t));return {x:p.x,y:p.y}}
function renderTripPanel(){
 const t=visibleTrip(),show=worldMap()&&!!t&&tripOpen;
 $('tripPanel').hidden=!show;$('tripBtn').hidden=!(mj||t);$('tripBtn').setAttribute('aria-expanded',String(show));$('tripBtn').classList.toggle('active',show||action==='trip');
 if(!show)return;const done=tripDone(t),left=t.totalKm-done;
 $('tripTarget').textContent='Destination : '+tripName(t)+(online&&t.participants?.length?' · '+t.participants.map(p=>p.nom).join(', '):'');$('tripDone').textContent=done+' pts';$('tripLeft').textContent=left+' pts';const route=tripRoute(t),totalPhysical=route.at(-1).km,actualKm=positionAt(route,routeEffort(t)).km;$('tripPhysical').textContent=formatDistance(actualKm)+' parcourus sur '+formatDistance(totalPhysical)+' réels';$('tripProgress').max=t.totalKm;$('tripProgress').value=done;$('tripTotal').textContent='Coût : '+t.totalKm+' pts';$('tripStatus').textContent=left?'En cours':'Destination atteinte';
 $('rollForm').hidden=!mj||!left;$('tripActions').hidden=!mj;$('undoRoll').disabled=!t.rolls.length;$('endTrip').textContent=left?'Clore le déplacement':'Terminer le déplacement';$('rollHistory').hidden=!t.rolls.length;
 const list=$('rollList');list.replaceChildren();let walked=0;
 const entries=t.rolls.map((n,i)=>{const actual=Math.min(n,Math.max(0,t.totalKm-walked));walked+=actual;return {n,i,actual}});
 for(const item of entries.slice(-5).reverse()){const row=textEl('div','','roll-row');row.append(textEl('span','Lancer '+(item.i+1)),textEl('strong','D20 : '+item.n),textEl('span','+'+item.actual+' pts'));list.append(row)}
}
async function startTrip(point,name,markerId=null){
 if(!mj||!worldMap()||activeTrip()||!groupPosition()||!validPoint(point))return;
 const start=groupPosition(),km=distanceKm(start,point);if(km<0.001){$('editHint').textContent='Choisis une destination différente de la position actuelle.';$('editHint').hidden=false;return}
 let participants=[];if(online){try{participants=await rpc('participants')}catch(e){syncStatus(e.message);return}if(!mj||activeTrip())return;}const route=planRoute(start,point,routeMode);state.trip={id:uid(),participants,start:{...start},end:{x:point.x,y:point.y},totalKm:travelCost(route),rolls:[],name:name||'Point choisi',markerId,route,mode:routeMode};terrainOpen=false;
 destination=null;tripOpen=true;selected=null;setAction(null);renderPanel();renderHotspots();renderJourney();$('rollValue').value='';$('rollFeedback').hidden=true;$('saveStatus').textContent='Enregistrement…';saveNow();
}
function updateTripPosition(previous,feedback,previousDone){
 const t=activeTrip();if(!t)return;state.party=tripPoint(t);
 renderJourney();renderTripPanel();syncToolbar();
 if(selected)renderPanel();
 const pin=$('journeyLayer').querySelector('.party-pin');
 if(pin&&previous&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&pin.animate){
  const route=tripRoute(t),from=Math.min(previousDone??0,route.at(-1).cost),to=routeEffort(t),between=route.filter(p=>p.cost>Math.min(from,to)&&p.cost<Math.max(from,to));if(from>to)between.reverse();
  const frames=[{...previous,cost:from},...between,{...state.party,cost:to}].map(p=>({left:p.x*100+'%',top:p.y*100+'%',offset:Math.abs(p.cost-from)/(Math.abs(to-from)||1)}));if(from!==to)pin.animate(frames,{duration:520,easing:'linear'})
 }
 $('rollFeedback').textContent=feedback||'';$('rollFeedback').hidden=!feedback;$('saveStatus').textContent='Enregistrement…';saveNow();
}
function pointOnMap(e,p){if(p)return {x:p.x,y:p.y};const r=scene.getBoundingClientRect();const point={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};return validPoint(point)?point:null}
function setDestination(p,name){destination={x:p.x,y:p.y,name:name||'Point choisi',markerId:p.id||null};if(mj&&groupPosition())destination.route=planRoute(groupPosition(),destination,routeMode);renderJourney()}
function clearDistance(){destination=null;renderJourney()}
function renderJourney(){
 const layer=$('journeyLayer'),summary=$('journeySummary'),party=groupPosition();
 layer.replaceChildren();summary.hidden=true;summary.replaceChildren();
 if(!worldMap()||!party||!loaded)return;
 function drawSegment(a,b,cls){const dx=(b.x-a.x)*w,dy=(b.y-a.y)*h;if(Math.hypot(dx,dy)<.01)return;const line=textEl('div','',cls);Object.assign(line.style,{left:a.x*100+'%',top:a.y*100+'%',width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'});layer.append(line)}
 function drawPath(points,progress=0){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(progress>=b.cost){drawSegment(a,b,'journey-line journey-covered')}else if(progress<=a.cost){drawSegment(a,b,'journey-line')}else{const p=positionAt(points,progress);drawSegment(a,p,'journey-line journey-covered');drawSegment(p,b,'journey-line')}}}
 function showEnd(p){const end=textEl('div','','journey-end');end.style.left=p.x*100+'%';end.style.top=p.y*100+'%';layer.append(end)}
 const trip=visibleTrip();if(trip){
  const route=tripRoute(trip);drawPath(route,routeEffort(trip));showEnd(trip.end);
  if(tripDone(trip)<trip.totalKm){const label=textEl('div',(trip.totalKm-tripDone(trip))+' pts restants','journey-label');const mid=positionAt(route,(routeEffort(trip)+route.at(-1).cost)/2);Object.assign(label.style,{left:mid.x*100+'%',top:mid.y*100+'%'});layer.append(label)}
 }else if(destination){
  const route=mj?destination.route:null,km=route?route.at(-1).km:distanceKm(party,destination);
  if(km>0){if(route)drawPath(route);else drawSegment(party,destination,'journey-line');showEnd(destination);const label=textEl('div',route?travelCost(route)+' pts':formatDistance(km),'journey-label'),mid=route?positionAt(route,route.at(-1).cost/2):{x:(party.x+destination.x)/2,y:(party.y+destination.y)/2};Object.assign(label.style,{left:mid.x*100+'%',top:mid.y*100+'%'});layer.append(label)}
  summary.append(textEl('span','Vers '+destination.name),textEl('strong',formatDistance(km)),textEl('small',route?travelCost(route)+' pts · '+(routeMode==='auto'?'itinéraire optimisé':'trajet direct'):'À vol d’oiseau · estimation'));summary.hidden=false;
 }
 const pin=textEl('div','','party-pin');pin.style.left=party.x*100+'%';pin.style.top=party.y*100+'%';pin.append(textEl('span','','party-symbol'),textEl('span','Groupe','party-label'));layer.append(pin);
}
function clamp(){const bw=viewport.clientWidth,bh=viewport.clientHeight,sw=w*fitScale*zoom,sh=h*fitScale*zoom;tx=sw<=bw?(bw-sw)/2:Math.min(0,Math.max(bw-sw,tx));ty=sh<=bh?(bh-sh)/2:Math.min(0,Math.max(bh-sh,ty))}
function renderView(){clamp();scene.style.transform='translate('+tx+'px,'+ty+'px) scale('+(fitScale*zoom)+')';scene.style.setProperty('--pin-scale',String(1/(fitScale*zoom||1)));$('zoomLabel').textContent=Math.round(zoom*100)+' %';$('zoomIn').disabled=zoom>=8;$('zoomOut').disabled=zoom<=1}
function fit(){if(!loaded)return;fitScale=Math.min(viewport.clientWidth/w,viewport.clientHeight/h);zoom=1;tx=0;ty=0;renderView()}
function zoomTo(value,x=viewport.clientWidth/2,y=viewport.clientHeight/2){if(!loaded)return;const next=Math.max(1,Math.min(8,value));const ratio=next/zoom;tx=x-(x-tx)*ratio;ty=y-(y-ty)*ratio;zoom=next;renderView()}
function focusPlace(p){zoom=Math.min(8,Math.max(zoom,groupId()==='world'?2.2:1.55));tx=viewport.clientWidth/2-p.x*w*fitScale*zoom;ty=viewport.clientHeight/2-p.y*h*fitScale*zoom;renderView()}
function closeBrowse(){$('browse').hidden=true;$('placesBtn').setAttribute('aria-expanded','false')}
function closeDetail(){selected=null;setAction(null);renderPanel();renderHotspots()}
function selectPlace(p,focus=false){if(!mj&&!placePublic(p))return;closeBrowse();selected=p;setAction(null);if(worldMap()&&groupPosition()&&!visibleTrip())setDestination(p,p.name);renderPanel();renderHotspots();if(focus)focusPlace(p)}
function renderHotspots(){hotspotLayer.replaceChildren();hotspotLayer.classList.toggle('editing',mj);for(const p of places()){const b=document.createElement('button');b.className='hotspot'+(selected===p?' selected':'')+(mj&&!placePublic(p)?' secret-mark':'');b.title=p.name;b.setAttribute('aria-label','Ouvrir la fiche : '+p.name);Object.assign(b.style,{left:p.x*100+'%',top:p.y*100+'%',width:p.w*100+'%',height:p.h*100+'%'});b.addEventListener('click',e=>{if(performance.now()<suppressClick){e.preventDefault();return}if(action==='party'||action==='measure'||action==='trip'){handleJourneyAction(e,p);return}if(action==='terrain')return;if(mj&&action){positionMarker(e);return}selectPlace(p)});hotspotLayer.append(b)}}
function syncToolbar(){$('levelManager').hidden=!mj||groupId()==='world';const visibility=$('mapVisibility');visibility.hidden=!mj||activeId()==='world';visibility.textContent=mapNow().hidden?'Révéler la carte':'Masquer la carte';visibility.setAttribute('aria-pressed',String(!!mapNow().hidden));visibility.classList.toggle('danger',!!mapNow().hidden);$('moveMarker').disabled=!selected;$('deleteMarker').disabled=!selected;$('addMarker').classList.toggle('active',action==='add');$('moveMarker').classList.toggle('active',action==='move');$('placesBtn').hidden=places().length===0;const party=groupPosition(),isWorld=worldMap();$('partyBtn').hidden=!mj||!isWorld;$('partyBtn').textContent=party?'Déplacer le groupe':'Placer le groupe';$('partyBtn').classList.toggle('active',action==='party');$('clearParty').hidden=!mj||!isWorld||!party;$('travelTools').hidden=!isWorld||!party;$('clearRoute').hidden=!destination;$('measureBtn').setAttribute('aria-pressed',String(action==='measure'));$('measureBtn').classList.toggle('active',action==='measure');$('partyBtn').disabled=!!activeTrip();$('clearParty').disabled=!!activeTrip();$('measureBtn').disabled=!!visibleTrip();$('clearRoute').hidden=!destination||!!visibleTrip();renderTripPanel();$('routeModeWrap').hidden=!mj||!!activeTrip();$('routeMode').value=routeMode;renderTerrain()}
function setAction(next){action=next;$('panel').hidden=!!next||!selected;viewport.classList.toggle('placing',!!next);$('editHint').hidden=!next;$('editHint').textContent=next==='add'?'Clique sur la carte pour placer le marqueur. Échap pour annuler.':next==='move'?'Clique sur la nouvelle position du marqueur. Échap pour annuler.':next==='party'?'Clique sur un lieu ou un point de la carte pour placer le groupe. Échap pour annuler.':next==='measure'?'Clique sur la destination. Échap pour annuler.':next==='trip'?'Clique sur la destination du groupe. Échap pour annuler.':next==='terrain'?'Peins les terrains sur la carte. Molette pour zoomer.':'';syncToolbar()}
function handleJourneyAction(e,p=null){
 if(!worldMap()||!loaded)return;
 const point=pointOnMap(e,p);if(!point)return;
 if(action==='trip'&&mj){startTrip(point,p?.name,p?.id||null);return}
 if(action==='party'&&mj&&!activeTrip()){state.party=point;clearDistance();selected=null;setAction(null);renderPanel();renderHotspots();renderJourney();$('saveStatus').textContent='Enregistrement…';saveNow()}
 else if(action==='measure'&&groupPosition()){if(p){selectPlace(p);return}selected=null;setAction(null);setDestination(point);renderPanel();renderHotspots();syncToolbar()}
}
function positionMarker(e){if(!mj||!action||!loaded)return;const r=scene.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<0||x>1||y<0||y>1)return;
 if(action==='add'){const p={id:uid(),name:'Nouveau lieu',type:'Lieu-dit',x,y,w:.04,h:.04,child:null,hidden:false,description:'',secret:'',facts:[],hideLink:false};mapNow().places.push(p);selected=p}
 else if(action==='move'&&selected){selected.x=x;selected.y=y}
 setAction(null);mutate();renderPanel();
}
function renderPanel(){const d=$('detail');d.replaceChildren();$('panel').hidden=!selected;$('panel').classList.toggle('editor-panel',mj);$('panelLevel').textContent=mj?'FICHE MJ · '+mapNow().name.toUpperCase():mapNow().name.toUpperCase();$('closePanel').hidden=!selected;$('listTitle').textContent='Explorer les lieux';syncToolbar();renderList();if(!selected)return;
 const p=selected;if(mj){renderEditor(d,p);appendCityIntegration(d,p);return}
 d.append(textEl('h2',p.name));if(worldMap()&&groupPosition())addFact(d,'Distance du groupe',formatDistance(distanceKm(groupPosition(),p)));if(p.type)d.append(textEl('p',p.type,'sub'));if(p.description)d.append(textEl('p',p.description,'description'));for(const f of publicFacts(p))if(f.label)addFact(d,f.label,f.value);
 const child=childFor(p);if(child){const preview=document.createElement('img');preview.className='preview';displayImage(preview,maps()[child]);preview.alt='Aperçu de '+p.name;d.append(preview)}
 const acts=textEl('div','','detail-actions');if(child)acts.append(button((child==='city'||child.startsWith('capital-')||child.startsWith('city-'))?'Ouvrir la carte de la ville':child==='octavalis'?'Ouvrir la carte de l’île':child==='temple'?'Explorer le temple':'Ouvrir la carte détaillée',()=>navigateChild(child)));acts.append(button('Centrer sur le lieu',()=>focusPlace(p),true));d.append(acts);appendCityIntegration(d,p)
}
function appendCityIntegration(d,p){
 if(!online||!(worldMap()||p.child==='capital-octavalis'))return;
 const box=textEl('section','','editor-section city-integration');box.append(textEl('h3','Groupe et réputation'));d.append(box);
 rpc('city',{name:p.name,shopType:p.shopType,shopRegion:p.shopRegion,siteLieuId:p.siteLieuId}).then(info=>{
  if(!box.isConnected)return;
  if(info.cached)box.append(textEl('p','Données en cache ou en attente de synchronisation.','note'));
  if(info.heroes.length)addFact(box,'Héros en session',info.heroes.join(', '));
  else box.append(textEl('p',info.heroesAvailable?'Aucun héros en session.':'Liste des héros indisponible.','note'));
  for(const r of info.reps){addFact(box,r.label,(r.value>0?'+':'')+r.value+' · '+r.palier);box.append(textEl('p',r.effect,'note'))}
  if(mj){
   if(!p.siteLieuId)p.siteLieuId=info.id;
   const selectField=(label,items,current,change)=>{const l=textEl('label',label,'form-field'),sel=document.createElement('select');for(const [v,n] of items){const o=textEl('option',n);o.value=v;sel.append(o)}sel.value=current;sel.onchange=()=>{change(sel.value);saveSoon();box.remove();appendCityIntegration(d,p)};l.append(sel);box.append(l)};
   selectField('Type de boutique',[['','Aucune'],['capitale','Capitale'],['ville-grande','Grande ville'],['ville-moyenne','Ville moyenne'],['ville-petite','Petite ville'],['bourgade','Village / hameau'],['campement','Campement / fort']],info.type,v=>{p.shopType=v;p.siteLieuId=info.id});
   selectField('Région de boutique',[['','Non renseignée'],['commun','Royaume humain'],['nain','Montagne naine'],['elfe','Forêt elfique'],['pirate','Îles pirates'],['homme-sable','Désert'],['samurai','Île samuraï'],['orque','Plaines orques'],['nord','Grand Nord'],['volcan','Île volcanique']],info.region,v=>{p.shopRegion=v;p.siteLieuId=info.id});
  }
  if(info.type)box.append(button('Ouvrir la boutique',async()=>{if(mj&&!await saveNow())return;rpc('shop',info.type,info.region).catch(e=>syncStatus(e.message))}));
  if(mj)box.append(button('Gestion des héros',async()=>{if(await saveNow())rpc('gestion')},true));
 }).catch(()=>{if(box.isConnected)box.append(textEl('p','Réputation indisponible.','note'))});
}
function mapReaches(start,target,seen=new Set()){if(start===target)return true;if(seen.has(start)||!maps()[start])return false;seen.add(start);const m=maps()[start];return [...(m.levels||[]),...m.places.map(p=>p.child).filter(Boolean)].some(id=>mapReaches(id,target,seen))}
function renderEditor(d,p){
 d.append(textEl('h2',p.name));if(worldMap()&&groupPosition())addFact(d,'Distance du groupe',formatDistance(distanceKm(groupPosition(),p)));const changed=()=>saveSoon();
 const linked=childFor(p);
 if(linked){const preview=document.createElement('img');preview.className='preview';displayImage(preview,maps()[linked]);preview.alt='Aperçu de '+p.name;d.append(preview,button('Ouvrir la carte associée',()=>navigateChild(linked)))}
 const official=worldMap()?officialCapital(p):null;
 if(official&&p.child!==official.child)d.append(button('Associer le plan officiel',()=>{const id=official.child;if(!maps()[id])maps()[id]=structuredClone(window.ATLAS_INITIAL.maps[id]);p.child=id;mutate();renderPanel()},true));
 const name=addField(d,'Nom du lieu',p.name,v=>{p.name=v;d.querySelector('h2').textContent=v||'Sans nom';mutate()});name.placeholder='Nom du lieu';
 addField(d,'Type / sous-titre',p.type,v=>{p.type=v;changed()});
 check(d,'Masquer entièrement ce lieu aux joueurs',p.hidden,v=>{p.hidden=v;mutate()});
 addField(d,'Description visible par les joueurs',p.description,v=>{p.description=v;changed()},{multiline:true});
 const info=textEl('section','','editor-section');info.append(textEl('h3','Informations de la fiche'));d.append(info);
 for(const [i,f] of p.facts.entries()){const row=textEl('div','','fact-edit');const label=document.createElement('input');label.setAttribute('aria-label','Intitulé du champ '+(i+1));label.placeholder='Intitulé (ex. population)';label.value=f.label;label.oninput=()=>{f.label=label.value;changed()};const value=document.createElement('input');value.setAttribute('aria-label','Valeur du champ '+(i+1));value.placeholder='Valeur';value.value=f.value;value.oninput=()=>{f.value=value.value;changed()};const controls=textEl('div','','row');check(controls,'Réservé au MJ',f.hidden,v=>{f.hidden=v;changed()});controls.append(button('Retirer',()=>{p.facts.splice(i,1);mutate();renderPanel()},true));row.append(label,value,controls);info.append(row)}
 info.append(button('＋ Ajouter une information',()=>{p.facts.push({label:'',value:'',hidden:false});mutate();renderPanel()},true));
 addField(d,'Notes secrètes du MJ',p.secret,v=>{p.secret=v;changed()},{multiline:true,placeholder:'Jamais incluses dans l’atlas joueur'});
 const link=textEl('section','','editor-section');link.append(textEl('h3','Carte associée'));d.append(link);
 const select=document.createElement('select');select.id='linkedMap';const wrap=textEl('div','','form-field');const lab=textEl('label','Carte détaillée');lab.htmlFor=select.id;wrap.append(lab,select);link.append(wrap);const opt=(id,n)=>{let o=textEl('option',n);o.value=id;select.append(o)};opt('','Aucune carte');
 for(const [id,m] of Object.entries(maps()))if(id!=='world'&&!mapReaches(id,activeId()))opt(id,m.name);select.value=p.child||'';select.onchange=()=>{p.child=select.value||null;mutate();renderPanel()};
 check(link,'Masquer le lien vers cette carte aux joueurs',p.hideLink,v=>{p.hideLink=v;changed()});
 link.append(button('Importer et associer une image',()=>chooseFile({kind:'link',p,mapId:activeId(),name:p.name||'Carte'}),true));
 const size=textEl('section','','editor-section');size.append(textEl('h3','Zone cliquable'));d.append(size);
 for(const [key,title] of [['w','Largeur'],['h','Hauteur']]){const field=textEl('div','','form-field'),label=textEl('label',title+' · '+Math.round(p[key]*100)+' %'),range=document.createElement('input');range.type='range';range.min='1';range.max='35';range.step='.5';range.value=p[key]*100;range.id=uid();label.htmlFor=range.id;range.oninput=()=>{p[key]=Number(range.value)/100;label.textContent=title+' · '+range.value+' %';mutate()};field.append(label,range);size.append(field)}
 const acts=textEl('div','','detail-actions');acts.append(button('Déplacer le marqueur',()=>setAction('move'),true),button('Centrer sur le lieu',()=>focusPlace(p),true),button('Fermer la fiche',()=>{saveNow();closeDetail()}));d.append(acts)
}
function renderList(){const q=$('search').value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'');const l=$('list');l.replaceChildren();const pp=places().filter(p=>p.name.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(q)).sort((a,b)=>a.name.localeCompare(b.name,'fr'));for(const p of pp){const b=button(p.name,()=>selectPlace(p,true));b.className='place';if(childFor(p)||mj&&!placePublic(p))b.append(textEl('small',[childFor(p)?'Carte':'',mj&&!placePublic(p)?'Masqué':''].filter(Boolean).join(' · ')));l.append(b)}if(!pp.length)l.append(textEl('p','Aucun lieu à afficher.','note'))}
function renderCrumbs(){const c=$('crumbs');c.replaceChildren();path.forEach((v,i)=>{if(i)c.append(textEl('span','›'));if(i===path.length-1)c.append(textEl('strong',maps()[v].name+(mj&&maps()[v].hidden?' · Masquée':'')));else c.append(button(maps()[v].name,()=>{path=path.slice(0,i+1);levelId=null;navigate()}))});const f=$('floors');f.replaceChildren();const m=maps()[groupId()];const levels=(m.levels||[]).filter(mapAccessible);f.hidden=!levels.length;if(!f.hidden){for(const id of [groupId(),...levels]){const level=maps()[id];const label=(id===groupId()?(m.levelName||m.name):level.name)+(mj&&level.hidden?' · Masqué':'');const b=button(label,()=>{if(!mapAccessible(id))return;levelId=id===groupId()?null:id;navigate()});b.classList.toggle('active',activeId()===id);b.setAttribute('aria-pressed',String(activeId()===id));f.append(b)}}}
function setMapHidden(id,hidden){if(!mj||id==='world'||!maps()[id])return;maps()[id].hidden=!!hidden;saveSoon();renderCrumbs();renderPanel();renderHotspots();syncToolbar()}

function navigate(){if(!mj){const i=path.findIndex(id=>!mapPublic(id));if(i>=0){path=path.slice(0,i);if(!path.length)path=['world'];levelId=null}if(levelId&&!mapPublic(levelId))levelId=null}terrainOpen=false;terrainPointer=null;terrainLast=null;closeBrowse();selected=null;destination=null;setAction(null);$('journeyLayer').replaceChildren();$('journeySummary').hidden=true;$('search').value='';loaded=false;renderCrumbs();renderPanel();renderHotspots();$('loading').hidden=false;const m=mapNow(),token=++request;img.onload=()=>{if(token!==request)return;w=img.naturalWidth;h=img.naturalHeight;scene.style.width=w+'px';scene.style.height=h+'px';loaded=true;$('loading').hidden=true;fit();renderJourney()};img.onerror=()=>{$('loading').textContent='Impossible de charger cette carte.'};$('loading').textContent='Chargement de la carte…';img.alt=m.name;resolveImage(imgPath(m)).then(src=>{if(token!==request)return;img.src=src;if(img.complete&&img.naturalWidth)img.onload()}).catch(()=>{if(token===request)$('loading').textContent='Impossible de charger cette carte.'})}
function navigateChild(id){if(!mapAccessible(id)||path.includes(id))return;path.push(id);levelId=null;navigate()}
function world(){path=['world'];levelId=null;navigate()}
function switchMode(){if(readOnly||online&&!readyOnline)return;mj=!mj;$('modeBtn').textContent=mj?'Vue joueur':'Mode MJ';$('modeBtn').setAttribute('aria-pressed',String(mj));$('editorBar').hidden=!mj;if(!mj){saveNow();world()}else{closeDetail();renderCrumbs();renderHotspots();renderPanel();renderJourney()}}
function findPath(target){const found=new Set();function go(id,arr){if(found.has(id)||!maps()[id])return null;found.add(id);const next=[...arr,id];if(id===target)return {path:next,level:null};for(const l of maps()[id].levels||[]){if(l===target)return {path:next,level:l};}for(const m of [maps()[id],...(maps()[id].levels||[]).map(l=>maps()[l]).filter(Boolean)])for(const p of m.places){if(p.child){const r=go(p.child,next);if(r)return r}}return null}return go('world',[])}
function openMapById(id){if(!mj||!maps()[id])return;const route=findPath(id);const parent=!route?Object.keys(maps()).find(key=>key!==id&&maps()[key].levels?.includes(id)):null;path=route?.path||(parent?['world',parent]:['world',id]);levelId=route?.level||(parent?id:null);navigate()}
let pointers=new Map(),gesture=null,suppressClick=0;
function startGesture(){const pts=[...pointers.values()];if(pts.length===1){gesture={x:pts[0].x,y:pts[0].y,tx,ty,moved:false}}else if(pts.length===2){const [a,b]=pts;gesture={dist:Math.hypot(a.x-b.x,a.y-b.y),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,zoom,tx,ty,moved:true};scene.classList.add('dragging')}}
function relative(e){const r=viewport.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
viewport.addEventListener('pointerdown',e=>{if(e.target.closest('.map-tools, .map-hint')||e.button!==0)return;if(action==='terrain'&&mj&&terrainOpen){terrainPointer=e.pointerId;terrainLast=null;terrainUndo=terrainData().cells.slice();paintStroke(pointOnMap(e));viewport.setPointerCapture?.(e.pointerId);e.preventDefault();return}pointers.set(e.pointerId,relative(e));startGesture()});
window.addEventListener('pointermove',e=>{if(terrainPointer===e.pointerId){paintStroke(pointOnMap(e));return}if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,relative(e));const pts=[...pointers.values()];if(pts.length===1){const p=pts[0],dx=p.x-gesture.x,dy=p.y-gesture.y;if(Math.hypot(dx,dy)>5)gesture.moved=true;if(gesture.moved){scene.classList.add('dragging');tx=gesture.tx+dx;ty=gesture.ty+dy;renderView()}}else if(pts.length===2){const [a,b]=pts;if(!gesture.dist)return;let cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;zoom=Math.max(1,Math.min(8,gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/gesture.dist));let ratio=zoom/gesture.zoom;tx=cx-(gesture.cx-gesture.tx)*ratio;ty=cy-(gesture.cy-gesture.ty)*ratio;renderView()}});
function stop(e){if(terrainPointer===e.pointerId){terrainPointer=null;terrainLast=null;suppressClick=performance.now()+250;saveSoon();refreshRoutePreview();renderTerrain();return}if(!pointers.has(e.pointerId))return;if(gesture?.moved)suppressClick=performance.now()+250;pointers.delete(e.pointerId);if(pointers.size)startGesture();else{gesture=null;scene.classList.remove('dragging')}}window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);
viewport.addEventListener('wheel',e=>{e.preventDefault();const p=relative(e);zoomTo(zoom*Math.exp(-e.deltaY*.0018),p.x,p.y)},{passive:false});
viewport.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;const p=relative(e);zoomTo(zoom*1.6,p.x,p.y)});
viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;const moves={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]};if(moves[e.key]){e.preventDefault();tx+=moves[e.key][0];ty+=moves[e.key][1];renderView()}else if(e.key==='+'||e.key==='=')zoomTo(zoom*1.4);else if(e.key==='-')zoomTo(zoom/1.4)});
$('zoomIn').onclick=()=>zoomTo(zoom*1.4);$('zoomOut').onclick=()=>zoomTo(zoom/1.4);$('fit').onclick=fit;$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await viewport.requestFullscreen()}catch{}};
$('worldBtn').onclick=world;$('closePanel').onclick=closeDetail;$('search').oninput=renderList;$('showMarks').onchange=e=>hotspotLayer.classList.toggle('hide-marks',!e.target.checked);$('helpBtn').onclick=()=>$('help').showModal();$('helpClose').onclick=()=>$('help').close();
$('placesBtn').onclick=()=>{if(!$('browse').hidden){closeBrowse();return}closeDetail();$('browse').hidden=false;$('placesBtn').setAttribute('aria-expanded','true');$('search').focus()};
viewport.addEventListener('click',e=>{if(performance.now()<suppressClick||e.target.closest('button'))return;if(action==='party'||action==='measure'||action==='trip'){handleJourneyAction(e);return}if(action==='terrain')return;if(mj&&action){positionMarker(e);return}closeBrowse();if(selected)closeDetail();clearDistance();syncToolbar()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(action){setAction(null);renderPanel();return}closeBrowse();if(selected)closeDetail();clearDistance();syncToolbar()}});
$('partyBtn').onclick=()=>{if(!mj||!worldMap()||activeTrip())return;if(action==='party'){setAction(null);renderPanel();return}closeDetail();clearDistance();setAction('party')};
$('clearParty').onclick=()=>{if(!mj||!worldMap()||activeTrip())return;state.party=null;setAction(null);clearDistance();renderPanel();$('saveStatus').textContent='Enregistrement…';saveNow()};
$('measureBtn').onclick=()=>{if(!worldMap()||!groupPosition()||visibleTrip())return;if(action==='measure'){setAction(null);renderPanel();return}closeDetail();clearDistance();setAction('measure')};
$('terrainBtn').onclick=()=>{if(!mj||!worldMap())return;terrainOpen=!terrainOpen;if(terrainOpen){closeDetail();populateTerrainControls();setAction('terrain')}else if(action==='terrain')setAction(null);renderTerrain()};
$('terrainClose').onclick=()=>{terrainOpen=false;if(action==='terrain')setAction(null);renderTerrain()};
$('paintBtn').onclick=()=>{if(mj&&terrainOpen)setAction('terrain')};
$('panBtn').onclick=()=>{if(action==='terrain')setAction(null)};
$('undoTerrain').onclick=()=>{if(!mj||!terrainUndo)return;terrainData().cells=terrainUndo;terrainUndo=null;saveSoon();refreshRoutePreview();renderTerrain()};
$('brushSize').oninput=e=>{terrainBrush=Number(e.target.value);$('brushValue').value=terrainBrush};
$('routeMode').onchange=e=>{routeMode=e.target.value==='auto'?'auto':'direct';refreshRoutePreview()};
$('tripBtn').onclick=()=>{terrainOpen=false;renderTerrain();
 if(!worldMap()||!groupPosition())return;
 if(visibleTrip()){tripOpen=!tripOpen;renderTripPanel();return}
 if(!mj||activeTrip())return;
 if(action==='trip'){setAction(null);renderPanel();return}
 if(destination){const d=destination;startTrip(d,d.name,d.markerId);return}
 closeDetail();setAction('trip');
};
$('tripClose').onclick=()=>{tripOpen=false;renderTripPanel()};
$('rollForm').onsubmit=e=>{
 e.preventDefault();const t=activeTrip(),n=Number($('rollValue').value);
 if(!mj||!worldMap()||!t||tripDone(t)>=t.totalKm||!Number.isInteger(n)||n<1||n>20)return;
 const previous=groupPosition(),previousDone=tripDone(t),remaining=t.totalKm-previousDone;t.rolls.push(n);$('rollValue').value='';
 updateTripPosition(previous,n>remaining?'Arrivée ! '+(n-remaining)+' points excédentaires ignorés.':'+'+n+' points utilisés.',previousDone);
 if(tripDone(t)<t.totalKm)$('rollValue').focus();
};
$('undoRoll').onclick=()=>{const t=activeTrip();if(!mj||!worldMap()||!t?.rolls.length)return;const previous=groupPosition(),previousDone=tripDone(t);t.rolls.pop();updateTripPosition(previous,'Dernier lancer annulé.',previousDone)};
$('endTrip').onclick=async()=>{if(!mj||!worldMap()||!activeTrip()||$('endTrip').disabled)return;$('endTrip').disabled=true;if(online){if(!await saveNow()||!activeTrip()){$('endTrip').disabled=false;return}nextClose=activeTrip().id||null;}const closingTrip=state.trip;state.trip=null;tripOpen=false;destination=null;renderJourney();renderPanel();syncToolbar();$('rollFeedback').hidden=true;$('saveStatus').textContent='Enregistrement…';if(!await saveNow()&&online){state.trip=closingTrip;renderJourney();renderTripPanel();syncToolbar()}$('endTrip').disabled=false};
$('clearRoute').onclick=()=>{clearDistance();setAction(null);renderPanel()};
$('modeBtn').hidden=readOnly;$('modeBtn').onclick=switchMode;$('addMarker').onclick=()=>{closeDetail();setAction('add')};$('moveMarker').onclick=()=>{if(selected)setAction(action==='move'?null:'move')};let deleteTarget=null;
function requestMarkerDeletion(){
 if(!mj||!selected)return;
 deleteTarget={mapId:activeId(),markerId:selected.id};
 $('deleteMessage').textContent='Supprimer définitivement « '+selected.name+' » de cette carte ?';
 $('deleteDialog').showModal();
}
$('deleteMarker').onclick=requestMarkerDeletion;
$('cancelDelete').onclick=()=>{$('deleteDialog').close();deleteTarget=null};
$('deleteDialog').addEventListener('close',()=>{deleteTarget=null});
$('confirmDelete').onclick=()=>{
 const target=deleteTarget;deleteTarget=null;$('deleteDialog').close();
 if(!mj||!target)return;
 const map=maps()[target.mapId];if(!map)return;
 const index=map.places.findIndex(p=>p.id===target.markerId);if(index<0)return;
 map.places.splice(index,1);
 if(destination?.markerId===target.markerId)clearDistance();closeDetail();renderHotspots();renderList();syncToolbar();$('saveStatus').textContent='Enregistrement…';saveNow();
};
// The root map is also the first plan. Extra plans belong to its ordered level list.
const canManageLevels=id=>mj&&!readOnly&&id!=='world'&&!!maps()[id];
function addLevelPlan(parentId,name,image,hidden=false){
 if(!canManageLevels(parentId)||!name.trim())return null;
 const parent=maps()[parentId],id='map-'+uid();
 maps()[id]={name:name.trim(),image,places:[],hidden:!!hidden};
 if(!parent.levelName)parent.levelName=parent.name;
 if(!Array.isArray(parent.levels))parent.levels=[];
 parent.levels.push(id);return id;
}
function renameLevelPlan(parentId,id,name){
 if(!canManageLevels(parentId)||!name.trim())return false;
 const parent=maps()[parentId];
 if(id===parentId)parent.levelName=name.trim();
 else if(parent.levels?.includes(id)&&maps()[id])maps()[id].name=name.trim();
 else return false;
 return true;
}
function moveLevelPlan(parentId,id,delta){
 if(!canManageLevels(parentId)||![-1,1].includes(delta))return false;
 const levels=maps()[parentId].levels||[],i=levels.indexOf(id),j=i+delta;
 if(i<0||j<0||j>=levels.length)return false;
 [levels[i],levels[j]]=[levels[j],levels[i]];return true;
}
function otherLevelReferences(parentId,id){
 return Object.entries(maps()).some(([key,m])=>(key!==parentId&&(m.levels||[]).includes(id))||m.places.some(p=>p.child===id));
}
function removeLevelPlan(parentId,id){
 if(!canManageLevels(parentId)||id===parentId||!maps()[parentId].levels?.includes(id))return false;
 const parent=maps()[parentId];
 const shared=otherLevelReferences(parentId,id);
 parent.levels=parent.levels.filter(l=>l!==id);
 // Do not destroy a map independently associated with a different location.
 if(!shared)delete maps()[id];
 return true;
}
let pendingLevelDeletion=null;
function requestLevelDeletion(parentId,id){
 if(!canManageLevels(parentId)||id===parentId||!maps()[parentId].levels?.includes(id)||!maps()[id])return;
 const shared=otherLevelReferences(parentId,id);
 pendingLevelDeletion={parentId,id};
 $('levelDeleteMessage').textContent=shared
  ?'Retirer « '+maps()[id].name+' » des niveaux ? La carte restera disponible car elle est associée ailleurs.'
  :'Supprimer définitivement « '+maps()[id].name+' » et ses marqueurs ? Les autres niveaux ne seront pas modifiés.';
 $('levelDeleteDialog').showModal();
}
function cancelLevelDeletion(){
 pendingLevelDeletion=null;
 $('levelDeleteDialog').close();
}
async function confirmLevelDeletion(){
 const target=pendingLevelDeletion;
 pendingLevelDeletion=null;
 $('levelDeleteDialog').close();
 if(!target||!mj||readOnly)return;
 const {parentId,id}=target;
 if(!removeLevelPlan(parentId,id)){
  $('levelStatus').textContent='Ce niveau ne peut plus être supprimé.';return;
 }
 if(activeId()===id){
  if(groupId()===parentId){levelId=null;navigate()}
  else openMapById(parentId);
 }else renderCrumbs();
 if($('levelsDialog').open)renderLevelsManager();
 $('levelStatus').textContent='Niveau supprimé.';
 await saveNow();
}
$('confirmLevelDelete').onclick=confirmLevelDeletion;
$('cancelLevelDelete').onclick=cancelLevelDeletion;
$('levelDeleteDialog').addEventListener('cancel',()=>{pendingLevelDeletion=null});
$('levelDeleteDialog').addEventListener('close',()=>{pendingLevelDeletion=null});

function renderLevelsManager(){
 const parentId=groupId(),parent=maps()[parentId],list=$('levelList');
 if(!canManageLevels(parentId))return;
 $('levelsMapName').textContent=parent.name;
 list.replaceChildren();
 const ids=[parentId,...(parent.levels||[]).filter(id=>maps()[id])];
 for(const [index,id] of ids.entries()){
  const m=maps()[id],root=index===0,row=textEl('div','','level-row'),head=textEl('div','','level-row-head');
  head.append(textEl('strong',root?'Plan principal':'Niveau '+(index+1)),textEl('span',m.hidden?'Masqué aux joueurs':'Visible aux joueurs','note'));
  row.append(head);
  const form=textEl('div','','level-name-row'),input=document.createElement('input');input.type='text';input.value=root?(parent.levelName||parent.name):m.name;input.setAttribute('aria-label','Nom du '+(root?'plan principal':'niveau '+(index+1)));
  const rename=()=>{if(renameLevelPlan(parentId,id,input.value)){saveSoon();renderCrumbs();}else input.value=root?(parent.levelName||parent.name):m.name};
  input.addEventListener('change',rename);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}});
  form.append(input,button('Ouvrir',()=>{$('levelsDialog').close();levelId=root?null:id;navigate()},true));row.append(form);
  if(!root){
   const controls=textEl('div','','level-row-controls');
   const up=button('Monter',()=>{if(moveLevelPlan(parentId,id,-1)){saveSoon();renderCrumbs();renderLevelsManager()}},true);up.disabled=index===1;
   const down=button('Descendre',()=>{if(moveLevelPlan(parentId,id,1)){saveSoon();renderCrumbs();renderLevelsManager()}},true);down.disabled=index===ids.length-1;
   const del=button('Supprimer',()=>requestLevelDeletion(parentId,id),true);del.classList.add('danger');
   controls.append(up,down,del);row.append(controls);
  }else row.append(textEl('p','Le plan principal est conservé. Son image peut être remplacée dans Cartes.','note'));
  list.append(row);
 }
}
function openLevelsManager(){
 if(!canManageLevels(groupId()))return;
 $('newLevelName').value='';$('newLevelHidden').checked=false;$('levelStatus').textContent='';
 renderLevelsManager();$('levelsDialog').showModal();
}
$('levelManager').onclick=openLevelsManager;
$('levelsClose').onclick=()=>$('levelsDialog').close();
$('addLevel').onclick=()=>{
 if(!canManageLevels(groupId()))return;
 const name=$('newLevelName').value.trim();if(!name){$('newLevelName').focus();return}
 chooseFile({kind:'level',parentId:groupId(),name,hidden:$('newLevelHidden').checked});
};

function chooseFile(target){if(!mj)return;uploadFor=target;$('fileInput').click()}
$('fileInput').onchange=async e=>{const file=e.target.files[0],target=uploadFor;e.target.value='';if(!file||!target||!mj)return;try{if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Format non accepté. Choisis une image PNG, JPEG ou WebP.');if(file.size>35*1024*1024)throw Error('Image trop volumineuse (35 Mo maximum).');const image=online?await compressedImage(file):await fileData(file);if(!await imageValid(image))throw Error('Image non valide.');if(!mj)return;if(target.kind==='level'){const id=addLevelPlan(target.parentId,target.name,image,target.hidden);if(!id)throw Error('Impossible d’ajouter ce niveau.');$('levelsDialog').close();if(groupId()===target.parentId){levelId=id;navigate()}else openMapById(id)}else if(target.kind==='replace'){maps()[target.id].image=image;navigate()}
 else{const id='map-'+uid();maps()[id]={name:target.name,image,places:[]};if(target.kind==='link'){target.p.child=id;target.p.hideLink=false;mutate();if(selected===target.p)renderPanel()}else{$('mapsDialog').close();openMapById(id)}}await saveNow()}catch(err){alert(err.message)}};
$('mapVisibility').onclick=()=>setMapHidden(activeId(),!mapNow().hidden);
$('mapManager').onclick=()=>{if(!mj)return;const select=$('mapSelect');select.replaceChildren();for(const [id,m] of Object.entries(maps())){const o=textEl('option',m.name+(m.hidden?' · Masquée':''));o.value=id;select.append(o)}select.value=activeId();$('mapTitle').value=mapNow().name;$('mapHidden').checked=!!mapNow().hidden;$('mapHidden').disabled=activeId()==='world';$('newMapTitle').value='';$('mapsDialog').showModal()};
$('mapHidden').onchange=()=>{setMapHidden(activeId(),$('mapHidden').checked);const o=Array.from($('mapSelect').options).find(o=>o.value===activeId());if(o)o.textContent=mapNow().name+(mapNow().hidden?' · Masquée':'')};
$('mapsClose').onclick=()=>$('mapsDialog').close();$('openMap').onclick=()=>{$('mapsDialog').close();openMapById($('mapSelect').value)};
$('renameMap').onclick=()=>{const n=$('mapTitle').value.trim();if(!n)return;mapNow().name=n;saveSoon();$('mapsDialog').close();renderCrumbs();renderPanel()};
$('replaceMap').onclick=()=>{$('mapsDialog').close();chooseFile({kind:'replace',id:activeId()})};
$('newMap').onclick=()=>{const n=$('newMapTitle').value.trim();if(!n){$('newMapTitle').focus();return}chooseFile({kind:'new',name:n})};
$('exportMenu').onclick=()=>{$('exportStatus').textContent='';$('exportDialog').showModal()};$('exportClose').onclick=()=>$('exportDialog').close();
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}
function safeState(s){if(!s||s.version!==1||!s.maps||typeof s.maps!=='object'||!s.maps.world)throw Error('Sauvegarde incompatible.');const result={version:1,capitalMapsVersion:Number.isInteger(s.capitalMapsVersion)?s.capitalMapsVersion:0,capitalArtVersion:Number.isInteger(s.capitalArtVersion)?s.capitalArtVersion:0,mapVisibilityVersion:Number.isInteger(s.mapVisibilityVersion)?s.mapVisibilityVersion:0,installedCityMaps:Array.isArray(s.installedCityMaps)?s.installedCityMaps.filter(id=>typeof id==='string'):[],maps:Object.create(null),party:validPoint(s.party)?{x:s.party.x,y:s.party.y}:null,trip:readTrip(s.trip),terrain:readTerrain(s.terrain)};if(result.trip)result.party=tripPoint(result.trip);for(const [id,m] of Object.entries(s.maps)){if(!/^[a-zA-Z0-9_-]+$/.test(id)||!m||typeof m.name!=='string'||typeof m.image!=='string'||!(/^(assets\/[a-zA-Z0-9_.-]+|atlas-fs:[a-f0-9]{64}|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/.test(m.image))||!Array.isArray(m.places))throw Error('Carte invalide.');
 result.maps[id]={name:m.name,image:m.image,hidden:id!=='world'&&!!m.hidden,levelName:typeof m.levelName==='string'?m.levelName:undefined,levels:Array.isArray(m.levels)?m.levels.filter(x=>typeof x==='string'):[],places:m.places.map(p=>{if(!p||typeof p.name!=='string'||!['x','y','w','h'].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1))throw Error('Marqueur invalide.');return {id:String(p.id||uid()),name:p.name,type:String(p.type||''),shopType:typeof p.shopType==='string'?p.shopType:undefined,shopRegion:typeof p.shopRegion==='string'?p.shopRegion:undefined,siteLieuId:typeof p.siteLieuId==='string'?p.siteLieuId:undefined,x:p.x,y:p.y,w:Math.max(.005,p.w),h:Math.max(.005,p.h),child:typeof p.child==='string'?p.child:null,hidden:!!p.hidden,description:String(p.description||''),secret:String(p.secret||''),hideLink:!!p.hideLink,facts:Array.isArray(p.facts)?p.facts.map(f=>({label:String(f.label||''),value:String(f.value||''),hidden:!!f.hidden})):[]}})}}
 for(const m of Object.values(result.maps)){m.levels=m.levels.filter(id=>Object.hasOwn(result.maps,id));for(const p of m.places)if(!Object.hasOwn(result.maps,p.child))p.child=null}return result}
// Match by normalized name first: older MJ saves may use different marker IDs.
const capitalNameKey=name=>String(name||'').normalize('NFD').toLocaleLowerCase('fr').replace(/[^a-z0-9]/g,'');
const cityNameKey=name=>{const key=capitalNameKey(name);const alias=Object.entries(window.ATLAS_INITIAL.cityAliases||{}).find(([old])=>capitalNameKey(old)===key);return alias?capitalNameKey(alias[1]):key};
function officialCapital(p){
 if(readOnly||!p)return null;
 return window.ATLAS_INITIAL.maps.world.places.find(original=>(original.child?.startsWith('capital-')||original.child?.startsWith('city-'))&&cityNameKey(original.name)===cityNameKey(p.name))||null;
}
function upgradeCapitalMaps(saved){
 if(readOnly||saved.capitalMapsVersion>=2)return false;
 const initial=window.ATLAS_INITIAL;
 const capitals=initial.maps.world.places.filter(p=>p.child?.startsWith('capital-')&&initial.maps[p.child]);
 // An incomplete cached catalogue must never mark the migration as done.
 if(capitals.length!==8)return false;
 for(const original of capitals){
  const id=original.child;
  if(!Object.hasOwn(saved.maps,id))saved.maps[id]=structuredClone(initial.maps[id]);
  const matches=saved.maps.world.places.filter(p=>capitalNameKey(p.name)===capitalNameKey(original.name));
  for(const p of matches){
   if(!p.child||!Object.hasOwn(saved.maps,p.child))p.child=id;
   if(!p.type||p.type==='Lieu-dit')p.type=original.type;
   if(!p.description)p.description=original.description;
   if(!p.facts.length||(p.facts.every(f=>!f.hidden&&(!f.value||/^non renseign[ée]/i.test(f.value)))))p.facts=structuredClone(original.facts);
  }
 }
 saved.capitalMapsVersion=2;return true;
}
// Future approved towns use stable map IDs and a migration per city.
function upgradeCityMaps(saved){
 if(readOnly)return false;
 const initial=window.ATLAS_INITIAL;
 const installed=saved.installedCityMaps||[];
 let changed=false;
 for(const original of initial.maps.world.places){
  const id=original.child;
  if(!id?.startsWith('city-')||!initial.maps[id]||installed.includes(id))continue;
  if(!Object.hasOwn(saved.maps,id))saved.maps[id]=structuredClone(initial.maps[id]);
  for(const p of saved.maps.world.places.filter(p=>cityNameKey(p.name)===cityNameKey(original.name))){
   p.name=original.name;
   if(id!=='city-dahrasha'||!p.child||!Object.hasOwn(saved.maps,p.child))p.child=id;
   if(!p.type||p.type==='Lieu-dit')p.type=original.type;
   if(!p.description)p.description=original.description;
   if(!p.facts.length||p.facts.every(f=>!f.hidden&&(!f.value||/^non renseign[ée]/i.test(f.value))))p.facts=structuredClone(original.facts);
  }
  installed.push(id);changed=true;
 }
 saved.installedCityMaps=installed;return changed;
}
// Update official capital illustrations once, without discarding custom maps or MJ data.
function upgradeCapitalArt(saved){
 if(readOnly||saved.capitalArtVersion>=1)return false;
 const initial=window.ATLAS_INITIAL;
 if(initial.capitalArtVersion!==1||!initial.maps['capital-octavalis'])return false;
 for(const id of Object.keys(initial.maps).filter(id=>id.startsWith('capital-')&&id!=='capital-octavalis')){
  const m=saved.maps[id];
  if(!m)saved.maps[id]=structuredClone(initial.maps[id]);
  else if(m.image==='assets/'+id+'.webp')m.image=initial.maps[id].image;
 }
 const arathor=saved.maps.city;
 if(!arathor)saved.maps.city=structuredClone(initial.maps.city);
 else if(arathor.image==='assets/arathor.png'){
  arathor.image=initial.maps.city.image;
  for(const p of arathor.places){
   const original=initial.maps.city.places.find(o=>capitalNameKey(o.name)===capitalNameKey(p.name)||(o.id===p.id&&o.child==='temple'&&p.child==='temple'));
   if(original)for(const k of ['x','y','w','h'])p[k]=original[k];
  }
 }
 if(!saved.maps['capital-octavalis'])saved.maps['capital-octavalis']=structuredClone(initial.maps['capital-octavalis']);
 const island=saved.maps.octavalis;
 if(!island)saved.maps.octavalis=structuredClone(initial.maps.octavalis);
 else if(island.image==='assets/octavalis.webp'){
  island.image=initial.maps.octavalis.image;
  const original=initial.maps.octavalis.places[0];
  const p=island.places.find(p=>p.child===original.child||capitalNameKey(p.name)===capitalNameKey(original.name));
  if(p){for(const k of ['x','y','w','h'])p[k]=original[k];if(!p.child)p.child=original.child;}
  else {const added=structuredClone(original);if(island.places.some(p=>p.id===added.id))added.id='octavalis-capital';island.places.push(added)}
 }
 // Keep official island/Arathor links available for legacy saves where the link was missing.
 for(const original of initial.maps.world.places.filter(p=>p.child==='octavalis'||p.child==='city')){
  for(const p of saved.maps.world.places.filter(p=>capitalNameKey(p.name)===capitalNameKey(original.name))){
   if(!p.child||!saved.maps[p.child])p.child=original.child;
   if(original.child==='octavalis'&&p.type==='Île')p.type=original.type;
  }
 }
 // Older imported backups may also have an official illustration reused on another map.
 const legacyImages=Object.fromEntries(Object.keys(initial.maps).filter(id=>id.startsWith('capital-')&&id!=='capital-octavalis').map(id=>['assets/'+id+'.webp',initial.maps[id].image]));
 legacyImages['assets/arathor.png']=initial.maps.city.image;
 legacyImages['assets/octavalis.webp']=initial.maps.octavalis.image;
 for(const m of Object.values(saved.maps))if(Object.hasOwn(legacyImages,m.image))m.image=legacyImages[m.image];
 saved.capitalArtVersion=1;return true;
}
function upgradeMapVisibility(saved){
 if(readOnly||saved.mapVisibilityVersion>=1)return false;
 const initial=window.ATLAS_INITIAL;
 if(initial.mapVisibilityVersion!==1)return false;
 for(const [id,m] of Object.entries(initial.maps))if(id!=='world'&&m.hidden&&saved.maps[id])saved.maps[id].hidden=true;
 saved.mapVisibilityVersion=1;return true;
}
function upgradeAtlasMaps(saved){const capitals=upgradeCapitalMaps(saved);const cities=upgradeCityMaps(saved);const art=upgradeCapitalArt(saved);const visibility=upgradeMapVisibility(saved);return capitals||cities||art||visibility}
$('backupExport').onclick=async()=>{try{const backup=structuredClone(state);for(const m of Object.values(backup.maps))if(m.image.startsWith('atlas-fs:'))m.image=await resolveImage(m.image);download(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),'atlas-jdr-sauvegarde-mj.json');$('exportStatus').textContent='Sauvegarde MJ préparée. Ne la partage pas avec les joueurs.'}catch(e){$('exportStatus').textContent=e.message}};
$('backupImport').onclick=()=>$('backupInput').click();
$('backupInput').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file||!mj)return;try{const newState=safeState(JSON.parse(await file.text()));if(!await confirmAction('Restaurer la sauvegarde ?', 'Remplacer les cartes et marqueurs actuels par cette sauvegarde ?'))return;if(online){for(const m of Object.values(newState.maps)){if(m.image.startsWith('data:')&&m.image.length>6.8*1024*1024)m.image=await compressedImage(await (await fetch(m.image)).blob())}}state=newState;upgradeAtlasMaps(state);terrainUndo=null;await saveNow();$('exportDialog').close();world()}catch(err){$('exportStatus').textContent=err.message}};
async function playerState(){const clean={version:1,maps:{},party:groupPosition()?{x:state.party.x,y:state.party.y}:null,trip:visibleTrip(true)?readTrip(visibleTrip(true)):null};async function visit(id){if(Object.hasOwn(clean.maps,id)||!mapPublic(id))return;const m=maps()[id];const out={name:m.name,image:m.image,levelName:m.levelName,levels:publicLevels(id),places:m.places.filter(placePublic).map(p=>({id:p.id,name:p.name,type:p.type,x:p.x,y:p.y,w:p.w,h:p.h,description:p.description,child:!p.hideLink&&mapPublic(p.child)?p.child:null,facts:publicFacts(p).map(f=>({label:f.label,value:f.value}))}))};clean.maps[id]=out;for(const l of out.levels)await visit(l);for(const p of out.places)if(p.child)await visit(p.child);if(out.image.startsWith('atlas-fs:'))out.image=await resolveImage(out.image);if(!out.image.startsWith('data:')){const r=await fetch(out.image);if(!r.ok)throw Error('Image inaccessible : '+m.name);out.image=await fileData(await r.blob())}}await visit('world');return clean}
$('playerExport').onclick=async()=>{const status=$('exportStatus');$('playerExport').disabled=true;status.textContent='Préparation de la carte joueur…';try{const clean=await playerState();const [html,css,js]=await Promise.all(['index.html?v=17','style-v16.css','atlas-v17.js'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('Export impossible.');return r.text()}));const data=JSON.stringify(clean).replace(/</g,'\\u003c');const doc=html.replace('<link rel="stylesheet" href="style-v16.css">','<style>'+css+'</style>').replace('<script src="base-data-v17.js"></script><script src="atlas-v17.js"></script>',()=>'<script>window.ATLAS_READ_ONLY=true;window.ATLAS_INITIAL='+data+';</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>').replace('JDR · Prototype indépendant','JDR · Atlas joueur');download(new Blob([doc],{type:'text/html'}),'atlas-jdr-joueurs.html');status.textContent='Atlas joueur préparé. Il contient uniquement les données visibles.'}catch(err){status.textContent=err.message}finally{$('playerExport').disabled=false}};
new ResizeObserver(()=>{if(loaded)fit()}).observe(viewport);
async function legacyImports(){return new Promise(resolve=>{setTimeout(()=>resolve([]),1200);try{const req=indexedDB.open('jdr-atlas-prototype');req.onupgradeneeded=()=>{req.transaction.abort();resolve([])};req.onerror=req.onblocked=()=>resolve([]);req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains('maps')){db.close();resolve([]);return}const rows=[];const r=db.transaction('maps').objectStore('maps').openCursor();r.onsuccess=()=>{const c=r.result;if(c){rows.push([c.key,c.value]);c.continue()}else{db.close();resolve(rows)}};r.onerror=()=>{db.close();resolve(rows)}}}catch{resolve([])}})}
world();$('modeBtn').disabled=!readOnly;
(async()=>{if(online){connectOnline();return}if(!readOnly){const saved=await dbGet('editor','state');if(saved){try{state=safeState(saved);if(upgradeAtlasMaps(state))await saveNow()}catch{$('saveStatus').textContent='Sauvegarde locale incompatible'}}else{const old=await legacyImports();if(old.length){for(const [key,blob] of old){const [,mapId,...parts]=String(key).split(':');const p=maps()[mapId]?.places.find(p=>p.name===parts.join(':'));if(p&&!p.child){const id='map-'+uid();maps()[id]={name:p.name,image:await fileData(blob),places:[]};p.child=id}}saveNow()}}}world();$('modeBtn').disabled=false})();

function confirmAction(title,message){
 return new Promise(resolve=>{
  const dlg=$('genericConfirm');$('genericTitle').textContent=title;$('genericMessage').textContent=message;
  let answer=false;dlg.onclose=()=>resolve(answer);$('genericYes').onclick=()=>{answer=true;dlg.close()};$('genericNo').onclick=()=>dlg.close();dlg.showModal();
 });
}
// ZIP sans dépendance (fichiers WebP déjà compressés). CRC-32 et répertoire central.
function makeZip(files){
 const enc=new TextEncoder(),locals=[],centrals=[];let offset=0,centralSize=0;
 const crc=data=>{let v=0xffffffff;for(const b of data){v^=b;for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)}return (v^0xffffffff)>>>0};
 for(const file of files){
  const n=enc.encode(file.name),b=file.bytes,c=crc(b),l=new Uint8Array(30+n.length),v=new DataView(l.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);l.set(n,30);
  const h=new Uint8Array(46+n.length),d=new DataView(h.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint32(16,c,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,n.length,true);d.setUint32(42,offset,true);h.set(n,46);
  locals.push(l,b);centrals.push(h);offset+=l.length+b.length;centralSize+=h.length;
 }
 const end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,files.length,true);d.setUint16(10,files.length,true);d.setUint32(12,centralSize,true);d.setUint32(16,offset,true);
 return new Blob([...locals,...centrals,end],{type:'application/zip'});
}
if(online){
 $('archiveSection').hidden=false;
 $('archiveExport').onclick=async()=>{
  if(!mj)return;const status=$('exportStatus');try{
   if(!await saveNow())throw Error('Sauvegarde en ligne requise.');
   const refs=[...new Set(Object.values(maps()).map(m=>m.image).filter(s=>s.startsWith('atlas-fs:')))];
   const files=[],manifest=[];for(const ref of refs){
    const data=await resolveImage(ref),m=/^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(data);if(!m)throw Error('Image invalide.');
    const filename='import-'+ref.slice(9)+'.'+(m[1]==='jpeg'?'jpg':m[1]);
    files.push({name:'src/assets/atlas/assets/'+filename,bytes:Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))});manifest.push({reference:ref,filename,maps:Object.entries(maps()).filter(([_,v])=>v.image===ref).map(([id,v])=>({id,name:v.name,hidden:!!v.hidden}))});
   }
   if(!files.length){status.textContent='Aucune nouvelle image à exporter.';return}
   files.push({name:'atlas-images-manifest.json',bytes:new TextEncoder().encode(JSON.stringify(manifest,null,2))});download(makeZip(files),'atlas-nouvelles-cartes.zip');status.textContent='Archive préparée. Après publication sur GitHub, utilise « Vérifier et transférer ». Les fichiers du dépôt public ne sont pas secrets.';
  }catch(e){status.textContent=e.message}
 };
 $('archiveMigrate').onclick=async()=>{
  if(!mj)return;const status=$('exportStatus');try{
   if(!await saveNow())return;const published=await rpc('published',state),refs=Object.keys(published);
   if(!refs.length){status.textContent='Aucune image publiée vérifiée.';return}
   if(!await confirmAction('Transférer les images publiées ?',refs.length+' fichier(s) GitHub vérifié(s) par empreinte. Les références seront remplacées puis les copies Firestore non utilisées supprimées.'))return;
   for(const m of Object.values(maps()))if(published[m.image])m.image=published[m.image];
   if(!await saveNow())throw Error('Transfert non enregistré ; aucune suppression.');
   await rpc('cleanup',refs);status.textContent=refs.length+' image(s) transférée(s).';navigate();
  }catch(e){status.textContent=e.message}
 };
 $('heroesBtn').hidden=false;$('heroesBtn').onclick=async()=>{if(await saveNow())rpc('gestion')};
}
