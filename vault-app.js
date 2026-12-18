
'use strict';
const icons={
 undo:'<path d="M9 14 4 9l5-5M4 9h10a6 6 0 1 1 0 12h-3"/>',
 redo:'<path d="m15 14 5-5-5-5m5 5H10a6 6 0 1 0 0 12h3"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.8-1.2"/>',
 // Panel-left: Lucide (ISC), https://lucide.dev/icons/panel-left
 panelLeft:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
 book:'<path d="M4 19.5V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14"/>',
 more:'<circle cx="5" cy="12" r="1.25"/><circle cx="12" cy="12" r="1.25"/><circle cx="19" cy="12" r="1.25"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
 cards:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6"/>',
 download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
 grip:'<circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',
 back:'<path d="m14.5 5-7 7 7 7"/>',
 forward:'<path d="m9.5 5 7 7-7 7"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>',
 copyAll:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2M2 10V5a3 3 0 0 1 3-3h5"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 edit:'<path d="m5 19 4-1 10-10-4-4L5 14l-1 5zM13 6l4 4"/>',
 title:'<path d="M4 5h16M12 5v14M8 19h8"/>',
 body:'<path d="M4 5h16M4 10h16M4 15h16M4 20h10"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5m-10.5-13v5m-2.5-2.5h5"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-5 5 6"/>',
 imagePlus:'<path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M3 17l5-5 4 4 4-5 5 6M18 2v8m-4-4h8"/><circle cx="8" cy="8" r="1"/>',
 alert:'<path d="M12 7v7M12 18h.01"/><circle cx="12" cy="12" r="10"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
const q=id=>document.getElementById(id);
const app=q('app'),input=q('photoInput'),editor=q('editorDialog'),confirm=q('confirmDialog'),imageViewer=q('imageViewerDialog');
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const create=(tag,cls)=>{const node=document.createElement(tag);if(cls)node.className=cls;return node};
function makeButton(name,label,cls='circle',action){const el=create('button',cls);el.type='button';el.className=cls;el.setAttribute('aria-label',label);el.innerHTML=icon(name);const editorOnly=['trash','grip','imagePlus','edit','plus','upload','copy','check','file','undo','redo'].includes(name);if(editorOnly)el.classList.add('editor-only');if(action)el.addEventListener('click',event=>{if(!editorOnly||canEdit())action(event)});return el}
let characters=[],activePath=[],characterGroup=null,database=null,urls=[],urlByBlob=new WeakMap(),editTarget=null,editDraft=[],draftVersion=0,draftLoading=0,deletion=null,pickerTarget=null,feedbackTimer=0,draggedImage=null,dropHighlight=null;
let pending=Promise.resolve(),ready,reorderSession=null;
const shiftAnimations=new WeakMap();
const titleContrastJobs=[];let titleContrastFrame=0;
const HISTORY_LIMIT=50,undoStack=[],redoStack=[];
let historyControls=null,selectedCard=null,cardClipboard=null;
const clipboardCards=new Set();

const imageList=arr=>Array.isArray(arr)?arr.filter(isAsset):[];
const labelsFor=(images,labels)=>images.map((_,i)=>typeof labels?.[i]==='string'?labels[i]:'');
const newCard=(images=[],labels=[],title='',text='')=>normalizeNode({id:uid(),title,text,images:[...images],imageLabels:labelsFor(images,labels),children:[]});
const textValue=card=>card?.text?.trim()?card.text:card?.title||'';
const hasText=card=>!!(card?.title?.trim()||card?.text?.trim());
const pathKey=path=>JSON.stringify(path);
function normalizeNode(c){
 const images=imageList(c.images),labels=labelsFor(images,c.imageLabels);
 const children=Array.isArray(c.children)?c.children.map(normalizeNode):[];
 // Preserve the first image as the cover. Any previously stacked images
 // become individual child cards; stable IDs keep them consistent on reload.
 const used=new Set(children.map(child=>child.id)),extras=[];
 for(let i=1;i<images.length;i++){
  const base=String(c.id)+'-image-'+(i+1);let id=base,n=1;
  while(used.has(id))id=base+'-'+(++n);used.add(id);
  extras.push({id,title:'',text:'',images:[images[i]],imageLabels:[labels[i]],children:[]})
 }
 return {...c,title:String(c.title||''),text:String(c.text||''),images:images.slice(0,1),imageLabels:labels.slice(0,1),children:[...extras,...children]}
}
// Cards may contain other cards at any level. Keep the original recursive
// structure when reading and writing the shared vault.
function orderByKeys(items,keys,keyOf){
 const remaining=new Map(items.map(item=>[keyOf(item),item])),result=[];
 for(const key of Array.isArray(keys)?keys:[]){if(remaining.has(key)){result.push(remaining.get(key));remaining.delete(key)}}
 return result.concat([...remaining.values()])
}
function normalize(c){
 if(c.vaultSchema===3)return normalizeNode(c);
 // Migrate the old gallery/portrait/block/reference model to the same recursive
 // card structure at every level. Retain the previous mixed sheet order.
 const legacyImage=isAsset(c.image)&&!Array.isArray(c.images)?[c.image]:[];
 const inside=Array.isArray(c.images)?imageList(c.images):legacyImage;
 const covers=Array.isArray(c.coverImages)?imageList(c.coverImages):legacyImage;
 const items=[];
 if(inside.length)items.push({key:'portrait:'+c.id+':',card:{id:'portrait-'+c.id,title:'',text:'',images:inside,imageLabels:labelsFor(inside,c.imageLabels),children:[],role:'portrait-copy'}});
 for(const b of c.blocks||[])items.push({key:'block:'+c.id+':'+b.id,card:normalizeNode({...b,children:[]})});
 for(const r of c.references||[])items.push({key:'reference:'+c.id+':'+r.id,card:normalizeNode({...r,children:[]})});
 return normalizeNode({vaultSchema:3,id:c.id,createdAt:c.createdAt||0,galleryOrder:c.galleryOrder,title:String(c.coverBlock?.title||''),text:String(c.coverBlock?.text||''),images:covers,imageLabels:labelsFor(covers,c.coverImageLabels),children:orderByKeys(items,c.sheetOrder,item=>item.card).map(item=>item.card)})
}
function gallerySort(a,b){
 const aa=Number.isFinite(a.galleryOrder)?a.galleryOrder:Infinity,bb=Number.isFinite(b.galleryOrder)?b.galleryOrder:Infinity;
 return aa!==bb?aa-bb:(a.createdAt||0)-(b.createdAt||0)
}
// Dropping more images on a populated card creates separate contents cards.
// Extra images remain inside the card instead of moving beside it.
function attachImages(card,images,labels){
 if(!images.length)return card;
 const empty=!card.images.length,offset=empty?1:0;
 return {...card,images:empty?[images[0]]:card.images,imageLabels:empty?[labels[0]||'']:card.imageLabels,
  children:[...card.children,...images.slice(offset).map((blob,i)=>newCard([blob],[labels[i+offset]||'']))]}
}
function rootCard(images=[],labels=[],title='',text='',group=characterGroup){
 return {...newCard(images,labels,title,text),vaultSchema:3,createdAt:Date.now(),chapterIds:chapterIdsForGroup(group)}
}
// Image bytes are retained in memory for display and uploaded to private cloud storage.
const BINARY_TAG='cv-binary-v1',FALLBACK_KEY='character-vault.local-fallback.v1',VIEW_KEY='character-vault.view.v1',NOTE_KEY='character-vault.notes-journal.v1';
const binaryCache=new WeakMap(),brokenBlobs=new WeakSet();
let storageState='loading',storageIssue='',legacyMissing=0;
function updateStorageStatus(state,issue=''){
 storageState=state;storageIssue=issue;
 for(const el of document.querySelectorAll?.('[data-storage-status]')||[]){
  if(cloudRole==='editor'){el.dataset.state=state;el.title=['saved','loading'].includes(state)?'Lock':storageLabel(state)}
 }
}
function readBytes(blob){
 if(typeof blob.arrayBuffer==='function')return blob.arrayBuffer();
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error||Error('Unable to read local file'));reader.readAsArrayBuffer(blob)})
}
function bytesToBase64(bytes){
 let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text)
}
function base64ToBytes(encoded){
 const raw=atob(encoded),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes
}
async function encodeBlob(blob){
 if(binaryCache.has(blob))return binaryCache.get(blob);
 let record;
 try{
  const bytes=new Uint8Array(await readBytes(blob));
  if(!bytes.length&&blob.size)throw Error('Unreadable file bytes');
  record={__cvBinary:BINARY_TAG,type:blob.type||'application/octet-stream',name:blob.name||'',data:bytesToBase64(bytes)}
 }catch(error){
  brokenBlobs.add(blob);record={__cvBinary:BINARY_TAG,type:blob.type||'application/octet-stream',name:blob.name||'',data:'',missing:true,expectedSize:blob.size||0}
 }
 binaryCache.set(blob,record);return record
}
function blobFromRecord(record){
 const blob=new Blob([base64ToBytes(record.data||'')],{type:record.type||'application/octet-stream'});
 binaryCache.set(blob,record);if(record.missing){brokenBlobs.add(blob);legacyMissing++}
 return blob
}
async function durableImage(file){
 // Read all bytes while the file is still available from the operating system.
 const encoded=await encodeBlob(file);if(encoded.missing)throw Error('Unable to read the file');const blob=blobFromRecord(encoded);
 return blob
}
async function decodeValue(value){
 if(value&&value.__cvBinary===BINARY_TAG&&typeof value.data==='string')return blobFromRecord(value);
 if(value instanceof Blob){
  // Migrate older records without discarding an image that Safari cannot read.
  try{const encoded=await encodeBlob(value);if(encoded.missing){legacyMissing++;return value}return blobFromRecord(encoded)}catch{legacyMissing++;brokenBlobs.add(value);return value}
 }
 if(Array.isArray(value)){const result=[];for(const item of value)result.push(await decodeValue(item));return result}
 if(value&&typeof value==='object'){const entries=[];for(const [key,item] of Object.entries(value))entries.push([key,await decodeValue(item)]);return Object.fromEntries(entries)}
 return value
}
function objectUrl(blob){
 if(blob?.type?.startsWith('image/')){
  const encoded=binaryCache.get(blob);
  if(encoded?.data)return 'data:'+encoded.type+';base64,'+encoded.data;
 }
 if(urlByBlob.has(blob))return urlByBlob.get(blob);
 const url=URL.createObjectURL(blob);urls.push(url);urlByBlob.set(blob,url);return url
}
function releaseUrls(){for(const url of urls)URL.revokeObjectURL(url);urls=[];urlByBlob=new WeakMap()}
// Cloud asset metadata is cheap; only visible images (and explicit file actions)
// request private bytes. Minimap previews reuse the reader's already-loaded bytes.
const visibleAssetJobs=new Map(),passiveAssetJobs=new Map();
let assetObserver=null;
function pruneAssetJobs(){
 for(const el of visibleAssetJobs.keys())if(!el.isConnected){assetObserver?.unobserve(el);visibleAssetJobs.delete(el)}
 for(const el of passiveAssetJobs.keys())if(!el.isConnected)passiveAssetJobs.delete(el)
}
function resetAssetJobs(){
 assetObserver?.disconnect();visibleAssetJobs.clear();passiveAssetJobs.clear()
}
function whenAssetVisible(el,job){
 if(typeof IntersectionObserver==='undefined'){queueMicrotask(()=>{if(el.isConnected)job()});return}
 if(!assetObserver)assetObserver=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const el=entry.target,start=visibleAssetJobs.get(el);assetObserver.unobserve(el);visibleAssetJobs.delete(el);
   if(start&&el.isConnected)start()
  }
 },{rootMargin:'200px 0px'});
 visibleAssetJobs.set(el,job);assetObserver.observe(el)
}
function notifyPassiveImages(asset){
 for(const [el,job] of passiveAssetJobs){
  if(!el.isConnected){passiveAssetJobs.delete(el);continue}
  if(job.asset===asset){passiveAssetJobs.delete(el);job.start()}
 }
}
function durableImageSource(img,asset,{passive=false}={}){
 if(brokenBlobs.has(asset)){showMissingImage(img);return}
 const epoch=cloudEpoch;
 function display(blob){
  if(brokenBlobs.has(blob)){showMissingImage(img);return}
  img.addEventListener('error',()=>{
   if(epoch!==cloudEpoch||!img.isConnected||img.classList.contains('unavailable-image'))return;
   // Try a byte-backed data URL once for browsers that cannot decode a blob URL.
   if(img.dataset.recoveryTried==='true'){showMissingImage(img);return}
   img.dataset.recoveryTried='true';
   encodeBlob(blob).then(record=>{
    if(epoch!==cloudEpoch||!img.isConnected)return;
    if(record.missing){showMissingImage(img);return}img.src='data:'+record.type+';base64,'+record.data
   }).catch(()=>{if(epoch===cloudEpoch&&img.isConnected)showMissingImage(img)})
  });
  img.decoding='async';img.src=objectUrl(blob)
 }
 if(!(asset instanceof CloudAsset)){display(asset);return}
 if(asset.blob){display(asset.blob);return}
 img.classList.add('asset-pending');img.setAttribute('aria-busy','true');
 const start=()=>{if(epoch!==cloudEpoch||!img.isConnected)return;
  materializeAsset(asset).then(blob=>{
   if(epoch===cloudEpoch&&img.isConnected)display(blob)
  }).catch(error=>{if(epoch===cloudEpoch&&img.isConnected){console.warn('Image load:',error);showMissingImage(img)}}).finally(()=>{
   if(epoch===cloudEpoch){img.classList.remove('asset-pending');img.removeAttribute('aria-busy')}
  })
 };
 if(passive)passiveAssetJobs.set(img,{asset,start});else whenAssetVisible(img,start)
}
function showMissingImage(img){
 img.classList.add('unavailable-image');img.alt='';
 img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200"><rect width="160" height="200" fill="#282828"/><g fill="none" stroke="#777" stroke-width="2"><rect x="60" y="79" width="40" height="34" rx="4"/><path d="M60 105l11-11 8 8 8-10 13 13M54 74l52 45"/></g></svg>')
}
function hasBroken(value){if(isAsset(value))return brokenBlobs.has(value)||!!(value instanceof CloudAsset&&value.blob&&brokenBlobs.has(value.blob));if(Array.isArray(value))return value.some(hasBroken);if(value&&typeof value==='object')return Object.values(value).some(hasBroken);return false}
// Shared vault: no local document writes, no account sign-in. Password roles are verified server-side.
const CLOUD_URL="https://wfxuxrvygyzonkflpwoq.supabase.co/functions/v1/comic-vault";
const CLOUD_KEY="sb_publishable_e2h4t8AvCobzftt36UrDbw_NJGq8qlJ";
const CLOUD_TAG='cv-cloud-asset-v1',CHUNK_SIZE=4*1024*1024;
const ACCESS_KEY='comic-vault-access-v1';
let accessGeneration=0,accessBusy=false;
const revocations=new Set();
let cloudRole=null,cloudToken=null,cloudRevision=0,cloudLoaded=false,cloudDirty=false,cloudConflict=false,cloudRetryTimer=0,cloudRetryDelay=1500;
let cloudAssets=new WeakMap(),cloudPlans=new WeakMap(),cloudLoads=new Map(),cloudRefs=new Map(),persistedPaths=new Set(),deletedPaths=new Set();
let cloudEpoch=0,cloudAbort=new AbortController();
class CloudAsset{
 constructor(record){this.record=record;this.epoch=cloudEpoch;this.type=record.type||'application/octet-stream';this.size=record.size;this.name=record.name||'';this.blob=null}
}
function isAsset(value){return value instanceof Blob||value instanceof CloudAsset}
function cloudReference(record){
 if(record.missing){const ref=new CloudAsset(record);brokenBlobs.add(ref);legacyMissing++;return ref}
 if(!Array.isArray(record.paths)||!record.paths.length||record.paths.some(p=>typeof p!=='string'||!p.startsWith('shared/')))throw Error('Invalid private asset reference');
 const key=record.paths[0];
 if(!cloudRefs.has(key))cloudRefs.set(key,new CloudAsset(record));
 return cloudRefs.get(key)
}
async function materializeAsset(asset){
 if(!(asset instanceof CloudAsset))return asset;
 if(asset.epoch!==cloudEpoch)throw Error('Session changed');
 if(asset.blob)return asset.blob;
 if(asset.record.missing){const blob=new Blob([],{type:asset.type});brokenBlobs.add(blob);cloudAssets.set(blob,asset.record);asset.blob=blob;return blob}
 const blob=await loadCloudBlob(asset.record);
 if(asset.epoch!==cloudEpoch)throw Error('Session changed');
 asset.blob=blob;if(brokenBlobs.has(blob))brokenBlobs.add(asset);notifyPassiveImages(asset);return blob
}
async function requireBlob(asset){
 const blob=await materializeAsset(asset);
 if(!(blob instanceof Blob)||brokenBlobs.has(blob))throw Error('File unavailable');
 return blob
}
let cloudSlots=0,cloudWaiters=[];
const accessDialog=q('accessDialog'),accessForm=q('accessForm'),accessMessage=q('accessMessage');
function storageLabel(state){return state==='saved'?'Saved to cloud':state==='saving'?'Saving…':state==='loading'?'Loading…':'Not saved'}
function canEdit(){return cloudRole==='editor'&&cloudLoaded}
function setCloudStatus(state,message=''){updateStorageStatus(state,message)}
function readAccessToken(){try{return localStorage.getItem(ACCESS_KEY)}catch{return null}}
function rememberAccess(token){try{localStorage.setItem(ACCESS_KEY,token)}catch{}}
function forgetAccess(token){try{if(!token||readAccessToken()===token)localStorage.removeItem(ACCESS_KEY)}catch{}}
function passwordMessage(error){return error.status===401||error.status===400?'Incorrect password.':error.status===403?'Editor password required.':error.status===429?'Too many attempts. Try again later.':'Unable to connect. Try again.'}
async function cloudApi(action,{method='GET',body,path,binary=false,token=cloudToken,signal}={}){
 const url=new URL(CLOUD_URL);url.searchParams.set('action',action);if(path)url.searchParams.set('path',path);
 const headers={apikey:CLOUD_KEY};if(token)headers['x-comic-access']=token;
 if(body!==undefined)headers['Content-Type']=body instanceof Blob?'application/octet-stream':'application/json';
 const response=await fetch(url,{method,headers,body:body===undefined?undefined:body instanceof Blob?body:JSON.stringify(body),cache:'no-store',credentials:'omit',keepalive:action==='lock',signal});
 if(!response.ok){let message='Cloud request failed ('+response.status+').';try{message=(await response.json()).error||message}catch{}const err=Error(message);err.status=response.status;throw err}
 return binary?response.blob():response.json()
}
function applyAccess(){document.body.classList.toggle('vault-locked',!cloudLoaded);document.body.classList.toggle('vault-viewer',cloudRole!=='editor');q('lockedHome').hidden=cloudLoaded}
function setAccessLoading(loading){
 q('vaultLoading').hidden=!loading;
 q('lockedButton').disabled=loading;
 accessMessage.classList.toggle('is-loading',loading);
 if(loading&&accessDialog.open)accessMessage.textContent='Loading…';
 else if(!loading&&accessMessage.textContent==='Loading…')accessMessage.textContent='';
}
function openAccessDialog(message=''){accessMessage.textContent=message;q('accessPassword').value='';if(!accessDialog.open)accessDialog.showModal();q('accessPassword').focus()}
function accessButton(){
 const button=makeButton('unlock','Lock','circle access-button');
 button.dataset.storageStatus='';button.dataset.state=cloudRole==='editor'?storageState:'locked';
 button.title=cloudRole==='editor'&&['saving','unsaved','conflict'].includes(storageState)?storageLabel(storageState):'Lock';
 button.addEventListener('click',lockVault);return button
}
async function cloudSlot(task){
 if(cloudSlots>=5)await new Promise(resolve=>cloudWaiters.push(resolve));else cloudSlots++;
 try{return await task()}finally{const next=cloudWaiters.shift();if(next)next();else cloudSlots--}
}
function collectCloudPaths(value,set=new Set()){
 if(value&&value.__cvCloud===CLOUD_TAG){for(const path of value.paths||[])set.add(path);return set}
 if(Array.isArray(value))for(const item of value)collectCloudPaths(item,set);
 else if(value&&typeof value==='object')for(const item of Object.values(value))collectCloudPaths(item,set);
 return set
}
function canonical(value){
 if(Array.isArray(value))return value.map(canonical);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
 return value
}
async function uploadCloudBlob(blob){
 const cached=cloudAssets.get(blob);
 if(cached&&cached.paths.every(p=>!deletedPaths.has(p)))return cached;
 if(brokenBlobs.has(blob))return {__cvCloud:CLOUD_TAG,type:blob.type||'application/octet-stream',size:blob.size,missing:true,paths:[]};
 let plan=cloudPlans.get(blob);
 if(!plan||plan.uid!=='shared'||plan.paths.some(p=>deletedPaths.has(p))){
  const count=Math.max(1,Math.ceil(blob.size/CHUNK_SIZE)),id=uid();
  plan={uid:'shared',paths:Array.from({length:count},(_,i)=>'shared/'+id+'/'+i),done:new Set(),promise:null};
  cloudPlans.set(blob,plan)
 }
 if(plan.promise)return plan.promise;
 const record={__cvCloud:CLOUD_TAG,type:blob.type||'application/octet-stream',name:blob.name||'',size:blob.size,paths:plan.paths};
 plan.promise=(async()=>{
  for(let i=0;i<plan.paths.length;i++){
   if(plan.done.has(i))continue;
   if(!canEdit())throw Error('Editor password required');
   const chunk=blob.slice(i*CHUNK_SIZE,(i+1)*CHUNK_SIZE,'application/octet-stream');
   await cloudSlot(()=>cloudApi('upload',{method:'POST',path:plan.paths[i],body:chunk}));plan.done.add(i)
  }
  cloudAssets.set(blob,record);return record
 })();
 try{return await plan.promise}finally{plan.promise=null}
}
async function encodeCloud(value){
 if(value instanceof CloudAsset){
  if(value.epoch!==cloudEpoch)throw Error('Session changed');
  if(!value.record.paths?.some(p=>deletedPaths.has(p)))return value.record;
  return uploadCloudBlob(await materializeAsset(value))
 }
 if(value instanceof Blob)return uploadCloudBlob(value);
 if(Array.isArray(value))return Promise.all(value.map(encodeCloud));
 if(value&&typeof value==='object')return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k,v])=>[k,await encodeCloud(v)])));
 return value
}
async function loadCloudBlob(record,token=cloudToken){
 if(record.missing){const b=new Blob([],{type:record.type});brokenBlobs.add(b);legacyMissing++;cloudAssets.set(b,record);return b}
 if(!Array.isArray(record.paths)||!record.paths.length||record.paths.some(p=>typeof p!=='string'||!p.startsWith('shared/')))throw Error('Invalid private asset reference');
 const key=record.paths[0];
 if(cloudLoads.has(key))return cloudLoads.get(key);
 const loads=cloudLoads,assets=cloudAssets,epoch=cloudEpoch,signal=cloudAbort.signal;
 const promise=(async()=>{
  // Every chunk remains private and uses the current authorized session.
  let chunks;
  try{chunks=await Promise.all(record.paths.map(path=>cloudSlot(()=>{
   if(signal.aborted)throw Error('Session changed');
   return cloudApi('file',{path,binary:true,token,signal})
  })))}
  catch(error){if(error.status!==404||epoch!==cloudEpoch)throw error;const b=new Blob([],{type:record.type});brokenBlobs.add(b);assets.set(b,record);legacyMissing++;return b}
  if(epoch!==cloudEpoch)throw Error('Session changed');
  const blob=new Blob(chunks,{type:record.type||'application/octet-stream'});
  if(blob.size!==record.size)throw Error('Incomplete stored file');
  assets.set(blob,record);return blob
 })();
 loads.set(key,promise);try{return await promise}catch(error){loads.delete(key);throw error}
}
function decodeCloud(value){
 if(value&&value.__cvCloud===CLOUD_TAG)return cloudReference(value);
 if(Array.isArray(value))return value.map(decodeCloud);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decodeCloud(v)]));
 return value
}
async function preserveRemovedAssets(nextPaths){
 // Undo/redo can refer to files no longer in the latest snapshot. Keep their
 // bytes before storage cleanup, without downloading unrelated assets.
 const removed=new Set([...persistedPaths].filter(p=>!nextPaths.has(p)));
 if(!removed.size)return;
 await Promise.all([...cloudRefs.values()].filter(ref=>ref.record.paths.some(p=>removed.has(p))).map(materializeAsset))
}
function scheduleCloudRetry(){
 clearTimeout(cloudRetryTimer);
 if(cloudConflict||!cloudLoaded||!cloudDirty)return;
 cloudRetryTimer=setTimeout(()=>{if(cloudLoaded&&cloudDirty&&!cloudConflict)queue(()=>saveCloudState(characters,comics)).catch(()=>{})},cloudRetryDelay);
 cloudRetryDelay=Math.min(30000,cloudRetryDelay*2)
}
async function cleanupCloudAssets(previous,next){
 const removed=[...previous].filter(p=>!next.has(p));for(const p of removed)deletedPaths.add(p);
 for(let i=0;i<removed.length;i+=50){
  try{await cloudApi('cleanup',{method:'DELETE',body:{paths:removed.slice(i,i+50)}})}catch(error){console.warn('Unused file cleanup:',error)}
 }
}
async function saveCloudState(nextCharacters=characters,nextComics=comics){
 if(!canEdit())throw Error('Editor password required.');
 const generation=accessGeneration,token=cloudToken;
 cloudDirty=true;
 if(cloudConflict){setCloudStatus('conflict','Not saved');return false}
 clearTimeout(cloudRetryTimer);setCloudStatus('saving');
 try{
  const snapshot={chapterSchema:1,characters:await encodeCloud(nextCharacters),comics:await encodeCloud(nextComics)};
  if(generation!==accessGeneration||token!==cloudToken)return false;
  const nextPaths=collectCloudPaths(snapshot);
  await preserveRemovedAssets(nextPaths);
  if(generation!==accessGeneration||token!==cloudToken)return false;
  const expected=cloudRevision;
  try{
   const saved=await cloudApi('save',{method:'PUT',body:{revision:expected,snapshot},token});if(generation!==accessGeneration)return false;cloudRevision=saved.revision;
  }catch(error){
   if(generation!==accessGeneration)return false;
   if(error.status!==409)throw error;
   const current=await cloudApi('state',{token});if(generation!==accessGeneration)return false;
   if(JSON.stringify(canonical(current.snapshot))===JSON.stringify(canonical(snapshot)))cloudRevision=current.revision;
   else{cloudConflict=true;setCloudStatus('conflict','Not saved');return false}
  }
  const previous=persistedPaths;persistedPaths=nextPaths;cloudDirty=false;cloudRetryDelay=1500;setCloudStatus('saved');
  // Only remove obsolete files after their references have been committed.
  await cleanupCloudAssets(previous,persistedPaths);return true
 }catch(error){if(generation!==accessGeneration)return false;console.warn('Cloud save:',error);setCloudStatus('unsaved','Not saved');if(error.status===401||error.status===403){openAccessDialog('Editor password required.')}else scheduleCloudRetry();return false}
}
// History keeps immutable metadata snapshots and the same immutable Blob objects.
 // Deleted cloud assets are automatically re-uploaded from these bytes by
 // uploadCloudBlob, so undo can restore even a deleted PDF or image.
function equalEditState(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||isAsset(a)||isAsset(b))return false;
 if(Array.isArray(a)!==Array.isArray(b))return false;
 if(Array.isArray(a))return a.length===b.length&&a.every((v,i)=>equalEditState(v,b[i]));
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&equalEditState(a[k],b[k]))
}
function historySnapshot(){return {characters:[...characters],comics:[...comics]}}
function pushHistory(stack,state){stack.push(state);if(stack.length>HISTORY_LIMIT)stack.shift()}
function updateHistoryControls(){
 if(historyControls){historyControls.undo.disabled=!canEdit()||!undoStack.length;historyControls.redo.disabled=!canEdit()||!redoStack.length}
}
function recordMutation(nextCharacters,nextComics){
 if(equalEditState(characters,nextCharacters)&&equalEditState(comics,nextComics))return false;
 pushHistory(undoStack,historySnapshot());redoStack.length=0;updateHistoryControls();return true
}
async function saveMutation(nextCharacters,nextComics){
 recordMutation(nextCharacters,nextComics);return saveCloudState(nextCharacters,nextComics)
}
function resetEditHistory(){undoStack.length=0;redoStack.length=0;historyControls=null;selectedCard=null;cardClipboard=null;clipboardCards.clear()}
function historyStep(direction){
 if(!canEdit()||modalOpen())return;
 if(reorderSession)abortReorder();
 // Queue pending notebook changes first, making them part of history.
 void flushAllNotes();
 return queue(async()=>{
  const source=direction==='undo'?undoStack:redoStack,destination=direction==='undo'?redoStack:undoStack;
  if(!source.length)return;
  const state=source.pop();pushHistory(destination,historySnapshot());updateHistoryControls();
  await saveCloudState(state.characters,state.comics);
  characters=state.characters;comics=state.comics;selectedCard=null;
  if(activeComicId&&!projectById(activeComicId)){activeComicId=null;comicPageId=null;workspaceMode='comics'}
  if(comicPageId&&!projectById(activeComicId)?.panels[comicPanel]?.some(p=>p.id===comicPageId))comicPageId=null;
  render();feedback(true)
 }).catch(()=>{updateHistoryControls();feedback(false)})
}
async function persist(records,remove=false,storeName='characters'){
 const current=storeName==='characters'?characters:comics,map=new Map(current.map(c=>[c.id,c]));
 for(const record of records){if(remove)map.delete(record.id);else map.set(record.id,record)}
 const proposed=[...map.values()];
 await saveMutation(storeName==='characters'?proposed:characters,storeName==='comics'?proposed:comics)
}
async function persistVaultTree(next){await saveMutation(next,comics);characters=next}
async function commitComicCollection(next){await saveMutation(characters,next);comics=next}
// Legacy browser data is read ONLY for an explicitly approved one-time move into an empty cloud account.
function legacyJson(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
async function readOldBrowserVault(){
 const fallback=legacyJson(FALLBACK_KEY,null);
 if(fallback?.characters&&fallback?.comics)return fallback;
 if(typeof indexedDB==='undefined')return null;
 return new Promise(resolve=>{
  let request;try{request=indexedDB.open('character-vault')}catch{return resolve(null)}
  request.onupgradeneeded=e=>{if(e.oldVersion===0){request.transaction.abort();resolve(null)}};
  request.onerror=()=>resolve(null);request.onblocked=()=>resolve(null);
  request.onsuccess=async()=>{
   const db=request.result;
   try{
    const read=name=>new Promise((ok,no)=>{if(!db.objectStoreNames.contains(name)){ok([]);return}const req=db.transaction(name,'readonly').objectStore(name).getAll();req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)});
    const [characters,comics]=await Promise.all([read('characters'),read('comics')]);resolve({characters,comics})
   }catch{resolve(null)}finally{db.close()}
  }
 })
}
function clearCloudMemory(){
 if(imageViewer.open)imageViewer.close();clearImageViewer();resetEditHistory();
 clearTimeout(cloudRetryTimer);clearTimeout(viewTimer);mobileNotesOpen=false;cloudLoaded=false;cloudDirty=false;cloudConflict=false;
 for(const timer of noteTimers.values())clearTimeout(timer);noteTimers.clear();noteDrafts.clear();
 if(readerCleanup)readerCleanup();readerCleanup=null;releaseUrls();characters=[];comics=[];activePath=[];characterGroup=null;activeComicId=null;workspaceMode='vault';comicPageId=null;comicEditMode=false;comicPanel='original';readerPositions={};
 cloudEpoch++;cloudAbort.abort();cloudAbort=new AbortController();resetAssetJobs();cloudAssets=new WeakMap();cloudPlans=new WeakMap();cloudLoads=new Map();cloudRefs=new Map();persistedPaths=new Set();deletedPaths=new Set();legacyMissing=0;
}
async function loadCloud({allowMigration=true}={}){
 const token=cloudToken,generation=accessGeneration;
 const row=await cloudApi('state',{token}),raw=row.snapshot;
 if(token!==cloudToken||generation!==accessGeneration)throw Error('Session changed');
 const restored=decodeCloud(raw);
 characters=(restored.characters||[]).map(normalize).sort(gallerySort);comics=(restored.comics||[]).map(normalizeProject).sort(gallerySort);
 cloudRevision=row.revision;persistedPaths=collectCloudPaths(raw);cloudLoaded=true;
 if(canEdit()&&allowMigration&&!characters.length&&!comics.length&&cloudRevision===0){
  const previous=await readOldBrowserVault();
  if((previous?.characters?.length||previous?.comics?.length)&&window.confirm('Move the existing vault from this browser into Supabase? The old copy will be left intact.')){
   characters=(await decodeValue(previous.characters)).map(normalize).sort(gallerySort);comics=(await decodeValue(previous.comics)).map(normalizeProject).sort(gallerySort);
   const journal=legacyJson(NOTE_KEY,{});for(const entry of Object.values(journal)){const p=comics.find(c=>c.id===entry?.projectId);if(p&&PANELS.includes(entry.panel)&&typeof entry.value==='string')p.notes={shared:mergeSharedNotes(p.notes,entry.value)}}
   if(cloudRevision===0)await saveCloudState(characters,comics)
  }
 }
 if(token!==cloudToken||generation!==accessGeneration)throw Error('Session changed');
 if(!cloudDirty)setCloudStatus('saved');applyAccess();render()
}
async function revokeSession(token){
 if(!token)return;revocations.add(token);try{await cloudApi('lock',{method:'POST',token});revocations.delete(token)}catch(error){if(error.status===401)revocations.delete(token);else console.warn('Session revocation failed',error)}
}
function hideVault(){
 if(reorderSession)abortReorder();
 accessGeneration++;clearCloudMemory();cloudToken=null;cloudRole=null;accessBusy=false;setAccessLoading(false);
 for(const dialog of [imageViewer,editor,confirm,q('comicEditorDialog'),q('categoryDialog'),accessDialog])if(dialog?.open)dialog.close();
 editTarget=null;editDraft=[];deletion=null;pickerTarget=null;draggedImage=null;clearImageViewer();
 q('editorImages').replaceChildren();q('blockTitle').value='';q('blockText').value='';q('comicTitleInput').value='';q('comicTextInput').value='';q('accessPassword').value='';
 setSidebar(false);app.replaceChildren();applyAccess();
}
async function unlockVault(password){
 const generation=++accessGeneration,oldToken=cloudToken;
 const auth=await cloudApi('unlock',{method:'POST',body:{password},token:null});
 if(generation!==accessGeneration){await revokeSession(auth.token);return}
 if(auth.role!=='editor'&&auth.role!=='viewer')throw Error('Invalid access response');
 if(cloudDirty&&auth.role!=='editor'){await revokeSession(auth.token);const error=Error('Editor password required.');error.status=403;throw error}
 if(cloudDirty&&auth.role==='editor'){
  cloudRole='editor';cloudToken=auth.token;rememberAccess(auth.token);cloudLoaded=true;applyAccess();accessDialog.close();await queue(()=>saveCloudState(characters,comics));render();if(oldToken!==auth.token)void revokeSession(oldToken);return
 }
 clearCloudMemory();cloudRole=auth.role;cloudToken=auth.token;applyAccess();
 try{await loadCloud();if(generation!==accessGeneration)return;rememberAccess(auth.token);accessDialog.close();if(oldToken!==auth.token)void revokeSession(oldToken)}
 catch(error){if(generation===accessGeneration){forgetAccess(auth.token);hideVault();void revokeSession(auth.token);openAccessDialog(passwordMessage(error))}throw error}
}
async function restoreStoredAccess(){
 const token=readAccessToken();if(!token||cloudLoaded||accessBusy)return;
 const generation=++accessGeneration;accessBusy=true;cloudToken=token;setAccessLoading(true);
 try{
  const auth=await cloudApi('session',{token});if(generation!==accessGeneration)return;
  if(!['editor','viewer'].includes(auth.role))throw Error('Invalid access response');
  cloudRole=auth.role;await loadCloud({allowMigration:false});if(generation===accessGeneration&&accessDialog.open)accessDialog.close()
 }catch(error){if(generation===accessGeneration){if(error.status===401||error.status===403)forgetAccess(token);hideVault()}}
 finally{if(generation===accessGeneration){accessBusy=false;setAccessLoading(false)}}
}
async function reloadCloud(){
 if(!cloudToken)return;await pending;clearCloudMemory();applyAccess();setAccessLoading(true);
 try{await loadCloud({allowMigration:false})}catch(error){openAccessDialog(passwordMessage(error))}finally{setAccessLoading(false)}
}
async function lockVault(){
 if(accessBusy)return;accessBusy=true;
 try{
  if(canEdit()){await flushAllNotes();await pending;
   if(cloudDirty&&!window.confirm('Unsaved changes. Lock anyway?'))return}
  const token=cloudToken;forgetAccess(token);hideVault();await revokeSession(token)
 }finally{accessBusy=false}
}
accessForm.addEventListener('submit',async e=>{
 e.preventDefault();if(accessBusy)return;accessBusy=true;const password=q('accessPassword').value;q('accessPassword').value='';q('accessSubmit').disabled=true;setAccessLoading(true);
 try{await unlockVault(password)}catch(error){accessMessage.textContent=passwordMessage(error);q('accessPassword').focus()}finally{accessBusy=false;q('accessSubmit').disabled=false;setAccessLoading(false)}
});
q('accessCancel').addEventListener('click',()=>{if(!accessBusy)accessDialog.close()});
q('lockedButton').addEventListener('click',()=>{if(!accessBusy)openAccessDialog()});
window.addEventListener('storage',event=>{
 if(event.key!==ACCESS_KEY&&event.key!==null)return;
 if(event.newValue===cloudToken&&cloudLoaded)return;
 if(cloudToken||cloudLoaded){hideVault()}
 if(event.newValue)void restoreStoredAccess();
});
window.addEventListener('online',()=>{for(const token of revocations)void revokeSession(token);if(canEdit()&&cloudDirty&&!cloudConflict)scheduleCloudRetry();else if(!cloudLoaded)void restoreStoredAccess()});
window.addEventListener('beforeunload',event=>{if(cloudDirty||noteDrafts.size||(canEdit()&&busyCount>0)){event.preventDefault();event.returnValue=''}});
function feedback(ok){const el=q('feedback');clearTimeout(feedbackTimer);el.innerHTML=icon(ok?'check':'alert');el.className='show'+(ok?'':' error');el.setAttribute('aria-label',ok?'Completed':'Unable to complete');feedbackTimer=setTimeout(()=>{el.className='';el.removeAttribute('aria-label')},1050)}
function pillFeedback(pill,ok){if(!pill?.isConnected)return;clearTimeout(pill._timer);pill.classList.remove('copied','failed');pill.classList.add(ok?'copied':'failed');pill.innerHTML=icon(ok?'check':'alert');pill._timer=setTimeout(()=>{pill.classList.remove('copied','failed');pill.innerHTML=icon('copy')},900)}
function queue(task){const generation=accessGeneration;const result=pending.then(()=>ready).then(()=>{if(generation!==accessGeneration||!canEdit())throw Error('Editor password required.');return task()});pending=result.catch(()=>{});return result}
function getNode(path){
 let list=characters,node=null;
 for(const id of path){node=list.find(c=>c.id===id);if(!node)return null;list=node.children}
 return node
}
const CHAPTER_GROUP_PREFIX='chapter:';
function chapterIdForGroup(group){return typeof group==='string'&&group.startsWith(CHAPTER_GROUP_PREFIX)?group.slice(CHAPTER_GROUP_PREFIX.length):null}
function chapterIdsOf(card){const valid=new Set(comics.map(p=>p.id));return [...new Set(Array.isArray(card?.chapterIds)?card.chapterIds.filter(id=>valid.has(id)):[])]}
function chapterIdsForGroup(group){const id=chapterIdForGroup(group);return id&&projectById(id)?[id]:[]}
function rootChapterMembership(card,group,inherited=[]){return {...card,chapterIds:group==='unassigned'?[]:[...new Set([...chapterIdsOf(card),...inherited,...chapterIdsForGroup(group)])]}}
function rootMatchesGroup(card,group=characterGroup){if(group==='unassigned')return !chapterIdsOf(card).length;const id=chapterIdForGroup(group);return !id||chapterIdsOf(card).includes(id)}
function getCards(path,group=characterGroup){return path.length?(getNode(path)?.children||[]):characters.filter(card=>rootMatchesGroup(card,group))}
function characterGroupName(group){if(group==='unassigned')return 'Unassigned';const id=chapterIdForGroup(group);return id?(projectById(id)?.title||'All Characters'):'All Characters'}
function openCharacterGroup(group){characterGroup=group;activePath=[];selectedCard=null;render();window.scrollTo(0,0)}
function removeChapterMembership(card,id){
 const children=card.children.map(child=>removeChapterMembership(child,id)),changed=children.some((c,i)=>c!==card.children[i]),assigned=Array.isArray(card.chapterIds)&&card.chapterIds.includes(id);
 return assigned||changed?{...card,children,...(assigned?{chapterIds:card.chapterIds.filter(x=>x!==id)}:{})}:card
}
function transformNode(node,path,index,fn){
 if(index===path.length)return fn(node);
 let found=false;
 const children=node.children.map(c=>{if(c.id!==path[index])return c;found=true;return transformNode(c,path,index+1,fn)});
 if(!found)throw Error('Card unavailable');
 return {...node,children}
}
async function updateNode(path,fn){
 const root=characters.find(c=>c.id===path[0]);if(!root||!path.length)throw Error('Card unavailable');
 const next=transformNode(root,path,1,fn);await persist([next]);characters=characters.map(c=>c.id===root.id?next:c)
}
async function appendCards(parentPath,items){
 if(!parentPath.length){await persist(items);characters=[...characters,...items]}
 else await updateNode(parentPath,c=>({...c,children:[...c.children,...items]}))
}
async function removeCard(path){
 if(!path.length)return;
 if(path.length===1){
  const c=getNode(path);if(!c)throw Error('Card unavailable');
  await persist([c],true);characters=characters.filter(old=>old.id!==c.id)
 }else await updateNode(path.slice(0,-1),c=>({...c,children:c.children.filter(child=>child.id!==path.at(-1))}))
}
function openSheet(path,{allowEmpty=false}={}){
 const node=getNode(path);if(!node||(!node.children.length&&!(allowEmpty&&canEdit())))return false;
 activePath=[...path];render();window.scrollTo(0,0);return true
}
function openCardContents(path,frame){
 if(openSheet(path))return;
 // Restart even on rapid repeated clicks. Reduced-motion users get a brief
 // outline instead of movement.
 frame.classList.remove('empty-card-shake');void frame.offsetWidth;frame.classList.add('empty-card-shake')
}
function closeSheet(){if(activePath.length)activePath=activePath.slice(0,-1);else if(characterGroup!==null)characterGroup=null;else return;selectedCard=null;render();window.scrollTo(0,0)}
function render(){
 if(!cloudLoaded){app.replaceChildren();return}
 if(readerCleanup)readerCleanup();readerCleanup=null;if(reorderSession)abortReorder();clearInsertionMarker();clearDragHighlight();
 while(activePath.length&&!getNode(activePath))activePath.pop();
 if(characterGroup==='unassigned'||(chapterIdForGroup(characterGroup)&&!projectById(chapterIdForGroup(characterGroup))))characterGroup='all';
 if(!editor.open&&!imageViewer.open)releaseUrls();
 clipboardCards.clear();historyControls=null;titleContrastJobs.length=0;app.replaceChildren();app.classList.toggle('comic-workspace-shell',workspaceMode==='comic');
 if(workspaceMode==='vault'){if(characterGroup===null&&!activePath.length)renderCharacterLibrary();else renderGrid(activePath)}else if(workspaceMode==='comics')renderComicLibrary();else renderComic();
 renderSidebar();pruneAssetJobs();scheduleViewSave()
}
function toolbar(left,...right){const bar=create('div','toolbar'),actions=create('div','toolbar-actions'),nav=create('div','toolbar-left');nav.append(makeButton('panelLeft','Toggle sidebar','circle sidebar-toggle',toggleSidebar));if(left)nav.append(left);bar.append(nav);if(canEdit()){
 const undo=makeButton('undo','Undo (⌘/Ctrl Z)','circle small history-button',()=>historyStep('undo')),redo=makeButton('redo','Redo (⌘/Ctrl Shift Z)','circle small history-button',()=>historyStep('redo'));
 undo.title='Undo (⌘Z / Ctrl+Z)';redo.title='Redo (⌘⇧Z / Ctrl+Shift+Z)';historyControls={undo,redo};updateHistoryControls();nav.append(undo,redo)
 }actions.append(...right);actions.append(accessButton());bar.append(actions);return bar}
function pick(target){if(target.kind==='editor'){q('editorPhotoInput').click();return}pickerTarget=target;input.click()}
function setDropTarget(card,path){card._dropTarget={kind:'card',path:[...path]};card.dataset.dropTarget='true';card.dataset.cardKey=path.at(-1)}
// Keep the image sequence on the current gallery level; text-only cards are skipped.
let viewerImages=[],viewerIndex=-1;
const previousImageButton=q('previousViewerImage'),nextImageButton=q('nextViewerImage');
function updateImageViewerControls(){
 const navigable=viewerImages.length>1;
 previousImageButton.hidden=nextImageButton.hidden=!navigable;
 previousImageButton.disabled=viewerIndex<=0;
 nextImageButton.disabled=viewerIndex<0||viewerIndex>=viewerImages.length-1;
 if(!navigable||!imageViewer.open)return;
 if(document.activeElement===previousImageButton&&previousImageButton.disabled)nextImageButton.focus({preventScroll:true});
 else if(document.activeElement===nextImageButton&&nextImageButton.disabled)previousImageButton.focus({preventScroll:true})
}
function clearImageViewer(){
 viewerImages=[];viewerIndex=-1;q('imageViewerStage').replaceChildren();updateImageViewerControls()
}
function showViewerImage(index){
 if(!cloudLoaded||index<0||index>=viewerImages.length)return;
 viewerIndex=index;const {blob,label}=viewerImages[index],image=create('img');image.id='imageViewerImage';image.alt=label||'Image';image.draggable=false;
 q('imageViewerStage').replaceChildren(image);durableImageSource(image,blob);
 updateImageViewerControls()
}
function openImageViewer(path){
 if(!cloudLoaded)return;
 const images=getCards(path.slice(0,-1)).filter(card=>card.images[0]).map(card=>({id:card.id,blob:card.images[0],label:card.imageLabels[0]||card.title}));
 const index=images.findIndex(card=>card.id===path.at(-1));if(index<0)return;
 viewerImages=images;showViewerImage(index);
 if(!imageViewer.open)imageViewer.showModal();
 q('closeImageViewer').focus({preventScroll:true})
}
function stepViewerImage(delta){if(imageViewer.open)showViewerImage(viewerIndex+delta)}
previousImageButton.innerHTML=icon('back');nextImageButton.innerHTML=icon('forward');
previousImageButton.addEventListener('click',()=>stepViewerImage(-1));
nextImageButton.addEventListener('click',()=>stepViewerImage(1));
q('closeImageViewer').innerHTML=icon('x');
q('closeImageViewer').addEventListener('click',()=>imageViewer.close());
imageViewer.addEventListener('close',()=>{if(!imageViewer.open)clearImageViewer()});
imageViewer.addEventListener('click',e=>{if(e.target===imageViewer||e.target===q('imageViewerStage'))imageViewer.close()});
// Titles use the actual pixels behind them, including object-fit's dark margins.
function titleTone(data){
 let sum=0,min=1,max=0,count=0;
 const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
 for(let i=0;i<data.length;i+=4){const lum=.2126*linear(data[i])+.7152*linear(data[i+1])+.0722*linear(data[i+2]);sum+=lum;min=Math.min(min,lum);max=Math.max(max,lum);count++}
 return {light:count>0&&sum/count>.179,mixed:max-min>.28}
}
function updateTitleContrast(overlay,img){
 if(!overlay.isConnected||!img.naturalWidth||!img.naturalHeight)return;
 try{
  const t=overlay.getBoundingClientRect(),r=img.getBoundingClientRect();
  if(!t.width||!t.height||!r.width||!r.height)return;
  const scale=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  const canvas=create('canvas');canvas.width=80;canvas.height=24;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#252525';ctx.fillRect(0,0,80,24);
  const sx=80/t.width,sy=24/t.height;
  ctx.drawImage(img,(r.left+(r.width-w)/2-t.left)*sx,(r.top+(r.height-h)/2-t.top)*sy,w*sx,h*sy);
  const tone=titleTone(ctx.getImageData(0,0,80,24).data);
  overlay.classList.toggle('title-on-light',tone.light);overlay.classList.toggle('title-mixed',tone.mixed);
 }catch{/* The default dark backing keeps the title legible if sampling fails. */}
}
function refreshTitleContrast(){
 if(titleContrastFrame)return;
 titleContrastFrame=requestAnimationFrame(()=>{titleContrastFrame=0;for(const [overlay,img] of titleContrastJobs)updateTitleContrast(overlay,img)})
}
window.addEventListener('resize',refreshTitleContrast);
function addCardTitle(frame,title,label='',image=null){
 const name=title?.trim()||label?.trim();if(!name)return;
 const overlay=create('span','block-title card-title-overlay');
 const primary=create('span','card-title-name');primary.textContent=name;overlay.append(primary);
 if(label?.trim()&&label.trim()!==name){const secondary=create('span','card-title-label');secondary.textContent=label;overlay.append(secondary)}
 overlay.title=name+(label?.trim()&&label.trim()!==name?' — '+label:'');frame.append(overlay);frame.classList.add('has-card-title');
 if(image){overlay.classList.add('image-card-title','title-mixed');titleContrastJobs.push([overlay,image]);image.addEventListener('load',()=>updateTitleContrast(overlay,image));refreshTitleContrast()}
}
function blockText(card,preview=false,editAction=null,actionOverride=null){
 const value=textValue(card),content=makeButton('body',actionOverride?'Open contents':value?'Copy '+(card.title||'card'):'Edit card',preview?'block-preview':'block-content',()=>{if(actionOverride)return actionOverride();if(cardClipboard?.cut)return;return value?copyText(value):editAction?.()});
 content.replaceChildren();const body=create('span','block-body');body.textContent=card.text||'';
 if(body.textContent)content.append(body);return content
}
function makeCard(node,path){
 const isParent=path.length===1;
 const card=create('article','vault-card character-card'+(isParent?' parent-card':' contents-card'));setDropTarget(card,path);wireClipboardCard(card,{kind:'character',path:[...path]});
 const frame=create('div','card-frame'),key=pathKey(path),blob=node.images[0],label=node.imageLabels[0]||'';
 const pill=makeButton('copy',blob?'Copy visible image':'Copy block','copy-pill');
 pill.disabled=!blob&&!textValue(node);
 let titleImage=null;
 const openContents=()=>openCardContents(path,frame);
 if(!blob)frame.append(blockText(node,false,null,openContents));
 else{
  if(node.text?.trim())frame.classList.add('has-preview');
  const preview=makeButton('image','Open contents','image-open-area',openContents);preview.replaceChildren();
  const img=create('img');titleImage=img;durableImageSource(img,blob);img.alt=label||node.title;img.draggable=false;
  // Full card drag still reorders. Option/Alt drag transfers the one image.
  if(canEdit())img.title='Drag to card center to nest, or edge to reorder. Option/Alt-drag moves only the image.';
  const resetImageDrag=()=>{img.draggable=false;img.classList.remove('image-transfer')};
  img.addEventListener('pointerdown',event=>{
   const transfer=canEdit()&&event.altKey&&event.pointerType!=='touch';
   img.draggable=!!transfer;img.classList.toggle('image-transfer',!!transfer);
  });
  img.addEventListener('pointerup',()=>{if(!draggedImage)resetImageDrag()});
  img.addEventListener('pointercancel',()=>{if(!draggedImage)resetImageDrag()});
  img.addEventListener('dragstart',event=>{
   if(!canEdit()||!img.classList.contains('image-transfer')||reorderSession){event.preventDefault();resetImageDrag();return}
   clearDragHighlight();draggedImage={blob,key,label,path:[...path],index:0};event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/x-character-vault-image','1')
  });
  img.addEventListener('dragend',()=>{if(draggedImage)card._dragClickUntil=Date.now()+350;resetImageDrag();draggedImage=null;clearDragHighlight()});
  preview.append(img);
  frame.append(preview);
  if(node.text?.trim())frame.append(blockText(node,true,null,openContents))
 }
 addCardTitle(frame,node.title,label,titleImage);
 frame.append(makeButton('trash','Delete card','circle small card-delete danger',()=>askDelete(path)));
 pill.addEventListener('click',()=>{if(blob)copyImage(blob,pill);else if(textValue(node))copyText(textValue(node),pill)});
 const actions=create('div','card-actions'),grip=makeButton('grip','Drag to reorder or move card into contents','circle small grab-handle');wireReorderGrip(grip,card);wireReorderGrip(card,card,{surface:true});
 const hasContents=node.children.length>0;
 actions.append(grip,makeButton('imagePlus','Add images to card','circle small',()=>pick({kind:'card',path:[...path]})));
 if(canEdit()){
  const contents=makeButton(hasContents?'arrow':'plus',hasContents?'Open contents':'Add contents','circle small open-sheet',()=>openSheet(path,{allowEmpty:true}));
  contents.title=hasContents?'Open contents':'Add contents';actions.append(contents)
 }else if(hasContents){
  const contents=makeButton('body','View Contents','view-contents-pill',openContents);contents.replaceChildren(document.createTextNode('View Contents'));actions.append(contents)
 }
 actions.append(makeButton('edit','Edit card','circle small',()=>showEditor(path)));
 const transfer=transferRow(pill,()=>characterDownloadFile(node));
 if(blob){
  const view=makeButton('zoom','View full image','circle small card-view-image',()=>openImageViewer(path));view.title='View full image';
  if(node.text?.trim()){
   const copyNote=makeButton('copy','Copy card text','circle small',()=>copyText(textValue(node)));copyNote.title='Copy card text';transfer.insertBefore(copyNote,transfer.lastElementChild)
  }
  transfer.insertBefore(view,transfer.lastElementChild)
 }
 card.append(frame,transfer,actions);return card
}
// All Characters is a virtual folder; chapter flags store its position in
// the same shared order used by the comic library and sidebar.
function characterGroupsFor(projects){
 const groups=projects.map(p=>({key:CHAPTER_GROUP_PREFIX+p.id,title:p.title,symbol:'folder'}));
 const beforeAll=projects.filter(p=>p.beforeAllCharacters===true).length;
 groups.splice(beforeAll,0,{key:'all',title:'All Characters',symbol:'cards'});
 return groups
}
function reorderCharacterGroups(projects,keys){
 const groups=orderByKeys(characterGroupsFor(projects),keys,g=>g.key);
 const ids=groups.map(g=>chapterIdForGroup(g.key)).filter(Boolean);
 return orderedChapters(orderByKeys(projects,ids,p=>p.id),groups.findIndex(g=>g.key==='all'))
}
function renderCharacterLibrary(){
 app.setAttribute('aria-label','Character Library');
 app.append(toolbar(null,makeButton('plus','New chapter','circle',()=>showCharacterChapterEditor(null,{isNew:true})),downloadAllButton(()=>characters.map(characterDownloadFile),'Character Library',characters.length)));
 const heading=create('div','library-heading');heading.textContent='Character Library';app.append(heading);
 const grid=create('div','gallery character-library-grid');grid._orderScope={comic:'character-groups'};
 const groups=characterGroupsFor(comics);
 for(const group of groups){
  const card=create('article','vault-card character-group-card'),frame=makeButton(group.symbol,'Open '+group.title,'card-frame character-group-frame',()=>openCharacterGroup(group.key));
  card.dataset.characterGroup=group.key;card.dataset.cardKey=group.key;frame.replaceChildren();
  const mark=create('span','character-group-symbol');mark.innerHTML=icon(group.symbol);
  const title=create('span','character-group-name');title.textContent=group.title;
  const count=create('span','character-group-count'),n=getCards([],group.key).length;count.textContent=n+(n===1?' character':' characters');
  frame.append(mark,title,count);card.append(frame);
  if(canEdit()){
   const grip=makeButton('grip','Drag to reorder '+group.title,'circle small grab-handle group-grip');grip.title='Drag to reorder';wireReorderGrip(grip,card);wireReorderGrip(card,card,{surface:true});
   const edit=makeButton('more',group.key==='all'?'Manage chapter assignments':'Edit '+group.title,'circle small group-edit editor-only',()=>showCharacterChapterEditor(chapterIdForGroup(group.key),{all:group.key==='all'}));edit.title=group.key==='all'?'Manage chapter assignments':'Edit '+group.title;
   card.append(grip,edit)
  }
  grid.append(card)
 }
 app.append(grid)
}
function renderGrid(path){
 app.setAttribute('aria-label',path.length?'Card sheet':'Character Library');
 const items=getCards(path),parent=[...path],plus=makeButton('plus','Add card','circle',()=>showEditor(null,parent));
 const back=path.length||characterGroup!==null?makeButton('back','Back one level','circle',closeSheet):null;
 if(path.length&&back){back.dataset.vaultBackDrop='true';back.title='Back — drag a card here to move it up one level'}
 const copyAll=makeButton('copyAll','Copy all images','circle copy-all-images',()=>copyAllImages(items.map(c=>c.images[0]).filter(Boolean),copyAll));copyAll.title='Copy all images on this page';copyAll.disabled=!items.some(c=>c.images.length);
 const title=path.length?(getNode(path)?.title||getNode(path)?.imageLabels[0]||'Card contents'):characterGroupName(characterGroup);
 const downloadAll=downloadAllButton(()=>items.map(characterDownloadFile),title,items.length);
 const bar=toolbar(back,...(items.length?[plus]:[]),copyAll,downloadAll);bar.classList.add('character-toolbar');app.append(bar);
 if(!path.length){const heading=create('div','library-heading');heading.textContent=title;app.append(heading)}
 if(!items.length){const empty=create('div','empty');empty.append(makeButton('plus','Add card','circle large',()=>showEditor(null,parent)));app.append(empty);return}
 const grid=create('div','gallery');grid._orderScope={path:parent,group:characterGroup};
 for(const node of items)grid.append(makeCard(node,[...parent,node.id]));
 app.append(grid)
}
function reorderVisibleRoots(roots,keys){
 const visible=new Set(keys),ordered=orderByKeys(roots.filter(c=>visible.has(c.id)),keys,c=>c.id);let i=0;
 return orderedRoots(roots.map(c=>visible.has(c.id)?ordered[i++]:c))
}
function saveOrder(grid){
 const scope=grid._orderScope,keys=Array.from(grid.children,node=>node.dataset.cardKey);if(!scope)return;
 if(scope.comic){reorderComics(grid,scope,keys);return}
 const parentPath=[...scope.path];
 queue(async()=>{
  if(!parentPath.length){
   await persistVaultTree(reorderVisibleRoots(characters,keys))
  }else await updateNode(parentPath,c=>({...c,children:orderByKeys(c.children,keys,child=>child.id)}));
  if(!grid.isConnected&&pathKey(activePath)===pathKey(parentPath))render()
 }).catch(()=>{render();feedback(false)})
}
function reduceMotion(){return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
function keysOfGrid(grid){return Array.from(grid.children,node=>node.dataset.cardKey)}
function moveCardTo(grid,card,index,animate=true){
 const cards=Array.from(grid.children),from=cards.indexOf(card);
 const minimum=minimumInsertion(grid);if(['sections','tabs'].includes(grid._orderScope?.comic)&&card.dataset.cardKey==='original')return false;index=Math.max(minimum,Math.min(cards.length-1,index));if(from<0||index===from)return false;
 const others=cards.filter(node=>node!==card),positions=new Map();
 if(animate&&!reduceMotion())for(const node of others)positions.set(node,node.getBoundingClientRect());
 for(const node of others){shiftAnimations.get(node)?.cancel();shiftAnimations.delete(node)}
 grid.insertBefore(card,from<index?cards[index].nextElementSibling:cards[index]);
 if(animate&&!reduceMotion())for(const node of others){
  const old=positions.get(node),now=node.getBoundingClientRect(),dx=old.left-now.left,dy=old.top-now.top;
  if((Math.abs(dx)>0.5||Math.abs(dy)>0.5)&&typeof node.animate==='function'){
   const animation=node.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:180,easing:'cubic-bezier(.2,.75,.3,1)'});
   shiftAnimations.set(node,animation)
  }
 }
 minimapRefresh?.();return true
}
let insertionMarker=null;
function minimumInsertion(grid){return ['sections','tabs'].includes(grid._orderScope?.comic)&&grid.children[0]?.dataset.cardKey==='original'?1:0}
function clearInsertionMarker(){if(insertionMarker){insertionMarker.remove();insertionMarker=null}}
function insertionSlot(grid,card,x,y,{horizontal=null,minSlot=0,target=null}={}){
 const cards=Array.from(grid.children),from=cards.indexOf(card);
 if(from<0)return null;
 const items=cards.map((node,i)=>{const r=node.getBoundingClientRect();return {node,i,left:r.left,top:r.top,right:r.left+r.width,bottom:r.top+r.height,width:r.width,height:r.height}});
 const rows=[];
 for(const item of items){let row=rows.find(row=>Math.abs(row[0].top-item.top)<4);if(!row){row=[];rows.push(row)}row.push(item)}
 const across=horizontal??rows.some(row=>row.length>1);
 let slot=from,anchor=items[from],before=true,neighbors=null;
 if(!Number.isFinite(x)||!Number.isFinite(y)){
  const hit=items.find(item=>item.node===target);if(!hit)return null;anchor=hit;before=hit.i<from;slot=hit.i+(before?0:1)
 }else if(across){
  const dist=row=>{const top=Math.min(...row.map(r=>r.top)),bottom=Math.max(...row.map(r=>r.bottom));return Math.max(top-y,y-bottom,0)};
  const row=rows.reduce((best,row)=>dist(row)<dist(best)?row:best,rows[0]);
  const next=row.find(item=>x<item.left+item.width/2);
  anchor=next||row[row.length-1];before=!!next;slot=anchor.i+(before?0:1)
 }else{
  const next=items.find(item=>y<item.top+item.height/2);
  anchor=next||items[items.length-1];before=!!next;slot=anchor.i+(before?0:1)
 }
 if(slot<minSlot){slot=minSlot;anchor=items[slot]||items[slot-1];before=slot<items.length}
 const neighbor=items[anchor.i+(before?-1:1)],offset=4;
 let geometry;
 if(across){
  const sameRow=neighbor&&Math.abs(neighbor.top-anchor.top)<4;
  const pos=sameRow?(before?(neighbor.right+anchor.left)/2:(anchor.right+neighbor.left)/2):(before?anchor.left-offset:anchor.right+offset);
  geometry={left:pos-1.5,top:anchor.top+3,width:3,height:Math.max(10,anchor.height-6)}
 }else{
  const pos=neighbor?(before?(neighbor.bottom+anchor.top)/2:(anchor.bottom+neighbor.top)/2):(before?anchor.top-offset:anchor.bottom+offset);
  geometry={left:anchor.left+3,top:pos-1.5,width:Math.max(10,anchor.width-6),height:3}
 }
 return {index:Math.max(minSlot,Math.min(cards.length-1,slot-(slot>from?1:0))),slot,geometry}
}
function paintInsertion(location){
 if(!location){clearInsertionMarker();return}
 if(!insertionMarker){insertionMarker=create('div','insertion-marker');insertionMarker.setAttribute('aria-hidden','true');document.body.append(insertionMarker)}
 const g=location.geometry;
 for(const key of ['left','top','width','height'])insertionMarker.style[key]=g[key]+'px';
}
function insideElement(node,container){for(let n=node;n;n=n.parentNode)if(n===container)return true;return false}
function restoreGrid(session){
 for(const node of session.initial)if(node.parentNode===session.grid)session.grid.append(node);
 for(const node of session.initial){shiftAnimations.get(node)?.cancel();shiftAnimations.delete(node)}
}
function cleanReorder(session){
 if(!session)return;
 if(session.scrollFrame)cancelAnimationFrame(session.scrollFrame);
 if(session.finishTimer)clearTimeout(session.finishTimer);
 if(session.liftFrame)cancelAnimationFrame(session.liftFrame);
 clearInsertionMarker();clearNestHighlight(session);session.ghost?.remove();
 session.card.classList.remove('reorder-placeholder');
 document.body.classList.remove('reordering','vault-nesting-drag');
 try{if(session.capture?.hasPointerCapture?.(session.pointerId))session.capture.releasePointerCapture(session.pointerId)}catch{}
 if(reorderSession===session)reorderSession=null
}
function abortReorder(){
 const session=reorderSession;if(!session)return;
 if(!session.landing)restoreGrid(session);
 cleanReorder(session)
}
function wireReorderGrip(handle,card,{surface=false,tab=false}={}){
 if(!canEdit())return;
 // Use pointer reordering for cards and tabs; only an explicit image transfer
 // may start a native drag, so hovering a card never becomes an image drop.
 handle.draggable=false;if(surface)handle.classList.add('reorderable-surface');
 handle.addEventListener('dragstart',e=>{if(!draggedImage||!e.target.classList?.contains('image-transfer'))e.preventDefault()});
 handle.addEventListener('pointerdown',e=>{
  if(!canEdit()||e.isPrimary===false||e.button>0||editor.open||comicEditor.open||categoryDialog.open||confirm.open||accessDialog.open)return;
  if(surface){
   // Drag the card itself, including its image and text preview; action
   // buttons remain clicks. Explicit image transfers bypass card sorting.
   if(e.pointerType==='touch'||e.target.classList?.contains('image-transfer')||e.target.closest?.('.card-actions,.card-delete,.card-transfer-row,.copy-pill,.drawer-project-actions,.grab-handle,.group-edit,input,textarea,select'))return;
  }
  if(reorderSession?.landing)cleanReorder(reorderSession);
  if(reorderSession||draggedImage)return;
  const grid=card.parentNode;if(!grid||(grid.children.length<2&&!(card._dropTarget&&grid._orderScope?.path?.length)))return;
  if(!surface&&!tab){e.preventDefault();e.stopPropagation();handle.focus({preventScroll:true})}else if(surface)e.preventDefault();
  clearDragHighlight();
  const rect=card.getBoundingClientRect();
  for(const node of grid.children){shiftAnimations.get(node)?.cancel();shiftAnimations.delete(node)}
  reorderSession={card,grid,handle,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,offsetX:e.clientX-rect.left,offsetY:e.clientY-rect.top,width:rect.width,height:rect.height,initial:Array.from(grid.children),initialKeys:keysOfGrid(grid),lifted:false,landing:false,tab};
  // Delay capture until pickup so a simple tap/click still opens a section.
 });
 handle.addEventListener('click',e=>{
  if(card._dragClickUntil>Date.now()){e.preventDefault();e.stopImmediatePropagation?.();return}
 },true);
 if(surface)return;
 handle.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||reorderSession||!canEdit()||(tab&&!e.altKey))return;
  const grid=card.parentNode;if(!grid||grid.children.length<2)return;e.preventDefault();
  const cards=Array.from(grid.children),from=cards.indexOf(card);
  const cols=cards.filter(node=>node.offsetTop===cards[0].offsetTop).length||1;
  const delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='ArrowUp'?-cols:cols;
  const before=card.getBoundingClientRect();
  if(moveCardTo(grid,card,from+delta)){
   const after=card.getBoundingClientRect();
   if(!reduceMotion()&&typeof card.animate==='function')card.animate([{transform:'translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px) scale(1.04)',filter:'drop-shadow(0 9px 7px #0008)'},{transform:'translate(0,0) scale(1)',filter:'none'}],{duration:240,easing:'ease-out'});
   saveOrder(grid);handle.focus({preventScroll:true})
  }
 })
}
function ghostPosition(session,x,y){session.ghost.style.transform='translate3d('+x+'px,'+y+'px,0)'}
function beginLift(session){
 clearDragHighlight();draggedImage=null;session.lifted=true;
 // Capturing on the grid keeps Safari's pointer stream alive even when the dragged card moves.
 session.capture=session.grid;try{session.capture.setPointerCapture(session.pointerId)}catch{}
 const ghost=create('div','drag-ghost'),clone=session.card.cloneNode(true);
 ghost.setAttribute('aria-hidden','true');ghost.inert=true;
 clone.removeAttribute('data-drop-target');clone.removeAttribute('data-card-key');clone.style.width='100%';clone.style.height=session.height+'px';clone.draggable=false;
 ghost.style.width=session.width+'px';ghost.append(clone);document.body.append(ghost);session.ghost=ghost;
 ghostPosition(session,session.x-session.offsetX,session.y-session.offsetY);
 session.card.classList.add('reorder-placeholder');document.body.classList.add('reordering');if(session.card._dropTarget)document.body.classList.add('vault-nesting-drag');
 // Delay the lifted class until the base position is painted, for a visible pickup.
 session.liftFrame=requestAnimationFrame(()=>{if(reorderSession===session&&!session.landing){ghost.getBoundingClientRect();ghost.classList.add('lifted')}});
 session.scrollFrame=requestAnimationFrame(()=>scrollDuringReorder(session))
}
function clearNestHighlight(session){
 const previous=session.nestDrop?.element;if(previous){previous.classList.remove('nest-drop-target','back-drop-target');delete previous.dataset.nestMessage}
 session.nestDrop=null
}
function pointInRect(x,y,r){return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
function findNestDrop(session){
 const source=session.card._dropTarget?.path,scope=session.grid._orderScope;
 if(!source||!scope?.path)return null;
 const {x,y}=session,back=app.querySelector('[data-vault-back-drop]');
 if(scope.path.length&&back&&pointInRect(x,y,back.getBoundingClientRect()))return {element:back,parent:scope.path.slice(0,-1),kind:'back'};
 const hit=document.elementFromPoint?.(x,y)?.closest?.('.character-card[data-drop-target]');
 for(const card of session.grid.children){
  if(card===session.card||!card._dropTarget||hit!==card)continue;
  const frame=card.querySelector('.card-frame');if(!frame)continue;
  const r=frame.getBoundingClientRect(),insetX=Math.min(30,r.width*.18),insetY=Math.min(35,r.height*.14);
  if(x>r.left+insetX&&x<r.right-insetX&&y>r.top+insetY&&y<r.bottom-insetY)return {element:card,parent:card._dropTarget.path,kind:'inside'}
 }
 return null
}
function updateReorder(session){
 ghostPosition(session,session.x-session.offsetX,session.y-session.offsetY);
 const nest=findNestDrop(session);
 if(nest?.element!==session.nestDrop?.element){
  clearNestHighlight(session);
  if(nest){session.nestDrop=nest;nest.element.classList.add(nest.kind==='back'?'back-drop-target':'nest-drop-target');nest.element.dataset.nestMessage=nest.kind==='back'?'Move up one level':'Move into contents'}
 }
 session.ghost.classList.toggle('nest-ready',!!session.nestDrop);
 if(session.nestDrop){session.destination=null;clearInsertionMarker();return}
 session.destination=insertionSlot(session.grid,session.card,session.x,session.y,{horizontal:session.tab?true:session.grid._orderScope?.sidebar?false:null,minSlot:minimumInsertion(session.grid)});
 paintInsertion(session.destination)
}
function scrollDuringReorder(session){
 if(reorderSession!==session||!session.lifted||session.landing)return;
 const scroller=session.grid.closest?.('.reader-scroll'),bounds=scroller?.getBoundingClientRect();
 const edge=72,top=session.y-(bounds?.top||0),bottom=(bounds?.bottom||innerHeight)-session.y;
 const delta=top<edge?-Math.min(19,(edge-top)*.3):bottom<edge?Math.min(19,(edge-bottom)*.3):0;
 if(delta){if(scroller){const old=scroller.scrollTop;scroller.scrollTop+=delta;if(scroller.scrollTop!==old)updateReorder(session)}else if(session.grid._orderScope?.sidebar){const old=drawer.scrollTop;drawer.scrollTop+=delta;if(drawer.scrollTop!==old)updateReorder(session)}else{const old=window.scrollY;window.scrollBy(0,delta);if(window.scrollY!==old)updateReorder(session)}}
 session.scrollFrame=requestAnimationFrame(()=>scrollDuringReorder(session))
}
function onReorderMove(e){
 const session=reorderSession;if(!session||session.landing||e.pointerId!==session.pointerId)return;
 session.x=e.clientX;session.y=e.clientY;
 if(!session.lifted&&Math.hypot(session.x-session.startX,session.y-session.startY)<5)return;
 if(!session.lifted)beginLift(session);
 e.preventDefault();updateReorder(session)
}
function onReorderUp(e){
 const session=reorderSession;if(!session||session.landing||e.pointerId!==session.pointerId)return;
 if(!session.lifted){cleanReorder(session);return}
 e.preventDefault();session.card._dragClickUntil=Date.now()+350;session.x=e.clientX;session.y=e.clientY;updateReorder(session);
 if(session.nestDrop){const drop=session.nestDrop,source=[...session.card._dropTarget.path],group=session.grid._orderScope.group;cleanReorder(session);void moveVaultCard(source,[...drop.parent],{back:drop.kind==='back',group});return}
 clearInsertionMarker();if(session.destination)moveCardTo(session.grid,session.card,session.destination.index);
 session.landing=true;if(session.scrollFrame)cancelAnimationFrame(session.scrollFrame);if(session.liftFrame)cancelAnimationFrame(session.liftFrame);
 const target=session.card.getBoundingClientRect();session.ghost.classList.add('landing');ghostPosition(session,target.left,target.top);
 if(keysOfGrid(session.grid).join('|')!==session.initialKeys.join('|'))saveOrder(session.grid);
 if(reduceMotion())cleanReorder(session);else session.finishTimer=setTimeout(()=>cleanReorder(session),240)
}
window.addEventListener('pointermove',onReorderMove,{passive:false,capture:true});
window.addEventListener('pointerup',onReorderUp,{passive:false,capture:true});
window.addEventListener('pointercancel',e=>{if(reorderSession&&!reorderSession.landing&&e.pointerId===reorderSession.pointerId)abortReorder()});
window.addEventListener('blur',()=>{if(reorderSession&&!reorderSession.landing)abortReorder()});
async function validImage(file){
 if(!(file instanceof Blob)||!file.type.startsWith('image/'))return false;
 try{const encoded=await encodeBlob(file);if(encoded.missing||!encoded.data)return false;await new Promise((resolve,reject)=>{const img=new Image;img.onload=resolve;img.onerror=reject;img.src='data:'+encoded.type+';base64,'+encoded.data});return true}catch{return false}
}
async function collectImages(files,sourceLabels=[]){
 const images=[],labels=[];let invalid=0;
 for(const [i,file] of files.entries()){if(await validImage(file)){images.push(await durableImage(file));labels.push(sourceLabels[i]||'')}else invalid++}
 return {images,labels,invalid}
}
function addImages(files,target,sourceLabels=[]){
 if(!files.length||!target)return;
 if(target.kind==='editor'){addEditorImages(files,sourceLabels);return}
 const group=target.group??characterGroup??'all';
 queue(async()=>{
  const {images,labels,invalid}=await collectImages(files,sourceLabels);
  if(!images.length){feedback(false);return}
  if(target.kind==='background'){
   const parent=target.path,added=images.map((image,i)=>parent.length?newCard([image],[labels[i]]):{...rootCard([image],[labels[i]],'','',group),createdAt:Date.now()+i});
   await appendCards(parent,added);if(!parent.length&&characterGroup===null){characterGroup=group;activePath=[]}
  }else if(target.kind==='card'){
   await updateNode(target.path,c=>attachImages(c,images,labels))
  }
  render();feedback(!invalid)
 }).catch(()=>feedback(false))
}
input.addEventListener('change',()=>{const files=Array.from(input.files||[]),target=pickerTarget;input.value='';pickerTarget=null;addImages(files,target)});
q('editorPhotoInput').addEventListener('change',()=>{const field=q('editorPhotoInput'),files=Array.from(field.files||[]);field.value='';addEditorImages(files,[])});
function showEditor(path=null,parentPath=activePath){
 if(!canEdit())return;const node=path?getNode(path):null;if((path&&!node)||(!path&&parentPath.length&&!getNode(parentPath)))return;
 editTarget={path:path?[...path]:null,parentPath:[...parentPath],group:characterGroup??'all',chapterIds:new Set(path?chapterIdsOf(node):chapterIdsForGroup(characterGroup))};draftVersion++;
 renderChapterAssignments(!path?!parentPath.length:path.length===1);
 editDraft=node?node.images.slice(0,1).map((blob,i)=>({blob,label:node.imageLabels[i]||'',added:false})):[];
 q('blockTitle').value=node?.title||'';q('blockText').value=node?.text||'';q('saveEditor').disabled=false;
 renderEditorImages();editor.showModal();q('blockTitle').focus()
}
function renderChapterAssignments(isRoot){
 const field=q('editorChapters'),list=q('editorChapterOptions');field.hidden=!isRoot||!comics.length;list.replaceChildren();if(field.hidden)return;
 for(const project of comics){const label=create('label','chapter-assignment'),check=create('input');check.type='checkbox';check.checked=editTarget.chapterIds.has(project.id);check.addEventListener('change',()=>{if(check.checked)editTarget.chapterIds.add(project.id);else editTarget.chapterIds.delete(project.id)});const title=create('span');title.textContent=project.title;label.append(check,title);list.append(label)}
}
function renderEditorImages(){
 const list=q('editorImages');list.replaceChildren();
 for(const item of editDraft){
  const mini=create('div','editor-mini'),preview=create('div','editor-mini-preview'),img=create('img');durableImageSource(img,item.blob);img.alt=item.label||'';img.draggable=false;
  preview.append(img,makeButton('x','Remove image from this card','circle small editor-remove',()=>{editDraft=editDraft.filter(v=>v!==item);renderEditorImages()}));
  const label=create('input','editor-image-label');label.type='text';label.value=item.label;label.placeholder='Label';label.maxLength=160;label.setAttribute('aria-label','Image label');label.addEventListener('input',()=>{item.label=label.value});
  mini.append(preview,label);list.append(mini)
 }
 if(!editDraft.length){const add=makeButton('imagePlus','Add image','editor-add',()=>pick({kind:'editor'}));list.append(add)}
}
async function addEditorImages(files,sourceLabels){
 if(!editor.open||editDraft.length||draftLoading||!files.length)return;if(files.length>1){feedback(false);return}const version=draftVersion;draftLoading++;q('saveEditor').disabled=true;
 try{
  const {images,labels,invalid}=await collectImages(files,sourceLabels);
  if(version!==draftVersion||!editor.open)return;
  editDraft=images.slice(0,1).map((blob,i)=>({blob,label:labels[i],added:true}));renderEditorImages();
  if(invalid)feedback(false)
 }catch{feedback(false)}finally{draftLoading--;if(!draftLoading&&editor.open)q('saveEditor').disabled=false}
}
q('cancelEditor').addEventListener('click',()=>editor.close());
editor.addEventListener('close',()=>{draftVersion++;editDraft=[];editTarget=null;q('editorImages').replaceChildren()});
q('editorForm').addEventListener('submit',e=>{
 e.preventDefault();const d=editTarget;if(!d||draftLoading)return;
 const title=q('blockTitle').value.trim(),text=q('blockText').value,draft=editDraft.map(item=>({...item,label:item.label.trim().slice(0,160)}));
 const images=draft.slice(0,1).map(i=>i.blob),labels=draft.slice(0,1).map(i=>i.label);q('saveEditor').disabled=true;
 queue(async()=>{
  if(d.path){
   await updateNode(d.path,c=>({...c,title,text,images,imageLabels:labels,...(d.path.length===1?{chapterIds:[...d.chapterIds]}:{})}))
  }else{
   const card=d.parentPath.length?newCard(images,labels,title,text):{...rootCard(images,labels,title,text,d.group),chapterIds:[...d.chapterIds]};
   await appendCards(d.parentPath,[card]);if(!d.parentPath.length&&characterGroup===null)characterGroup=d.group
  }
  editor.close();render();feedback(true)
 }).catch(()=>feedback(false)).finally(()=>q('saveEditor').disabled=false)
});
function askDelete(path){comicDeleteTarget=null;deletion=[...path];q('confirmMessage').hidden=true;q('confirmMessage').textContent='';confirm.showModal();q('cancelDelete').focus()}
q('cancelDelete').addEventListener('click',()=>confirm.close());
q('confirmDelete').addEventListener('click',()=>{
 const path=deletion,comicTarget=comicDeleteTarget;if(!path&&!comicTarget)return;q('confirmDelete').disabled=true;
 queue(async()=>{if(comicTarget){await removeComicTarget(comicTarget);comicDeleteTarget=null}else{await removeCard(path)}confirm.close();render();feedback(true)}).catch(()=>feedback(false)).finally(()=>q('confirmDelete').disabled=false)
});
async function copyText(text,pill=null){if(!canEdit())return;cardClipboard=null;refreshCardSelection();
 try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else{const field=create('textarea');field.value=text;field.style.cssText='position:fixed;opacity:0;left:0;top:0';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw Error('Copy failed')}if(pill)pillFeedback(pill,true);else feedback(true)}
 catch{if(pill)pillFeedback(pill,false);else feedback(false)}
}
async function pngBlob(blob){
 blob=await requireBlob(blob);
 if(blob.type==='image/png')return blob;
 const url=URL.createObjectURL(blob);try{const img=new Image;await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});const canvas=create('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(img,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('Conversion failed')),'image/png'))}finally{URL.revokeObjectURL(url)}
}
async function copyImage(blob,pill=null){
 if(!canEdit())return false;cardClipboard=null;refreshCardSelection();
 const generation=accessGeneration;
 try{
  if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('Image clipboard unavailable');
  await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob(blob)})]);
  if(generation===accessGeneration){if(pill)pillFeedback(pill,true);else feedback(true)}return true
 }catch{if(generation===accessGeneration){if(pill)pillFeedback(pill,false);else feedback(false)}return false}
}
function supportsSeparateClipboardImages(){
 const ua=navigator.userAgent||'';
 return /Mac/.test(navigator.platform||'')&&/Safari/.test(ua)&&!/Chrome|Chromium|CriOS|Edg|OPR|FxiOS/.test(ua)
}
async function imageContactSheet(blobs){
 if(blobs.length===1)return pngBlob(blobs[0]);
 const cols=Math.ceil(Math.sqrt(blobs.length)),rows=Math.ceil(blobs.length/cols);
 const cell=Math.max(1,Math.min(1200,Math.floor(4096/Math.max(cols,rows)))),gap=Math.min(12,Math.floor(cell*.025));
 const canvas=create('canvas');canvas.width=cols*cell;canvas.height=rows*cell;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image clipboard unavailable');
 try{
  for(const [i,asset] of blobs.entries()){
   const blob=await requireBlob(asset);
   const url=URL.createObjectURL(blob);
   try{
    const image=new Image;await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});
    if(!image.naturalWidth||!image.naturalHeight)throw Error('Image unavailable');
    const size=cell-gap*2,scale=Math.min(size/image.naturalWidth,size/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    ctx.drawImage(image,(i%cols)*cell+(cell-w)/2,Math.floor(i/cols)*cell+(cell-h)/2,w,h)
   }finally{URL.revokeObjectURL(url)}
  }
  return await canvasBlob(canvas,'image/png')
 }finally{canvas.width=canvas.height=1}
}
async function copyAllImages(blobs,button){
 if(!cloudLoaded||!blobs.length||button.disabled)return;
 if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined'){feedback(false);return}
 button.disabled=true;cardClipboard=null;refreshCardSelection();
 const separate=blobs.length>1&&supportsSeparateClipboardImages()&&!button._combinedFallback;
 try{
  const items=separate?blobs.map(blob=>new ClipboardItem({'image/png':pngBlob(blob)})):[new ClipboardItem({'image/png':imageContactSheet(blobs)})];
  await navigator.clipboard.write(items);button.innerHTML=icon('check');feedback(true);
  setTimeout(()=>{if(button.isConnected)button.innerHTML=icon('copyAll')},900)
 }catch{
  // Some pasteboards reject multiple items. Retry as a contact sheet
  // with a new user gesture if the browser won't allow this fallback now.
  if(separate){
   button._combinedFallback=true;button.title='Copy all images as one image';
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':imageContactSheet(blobs)})]);feedback(true)}catch{feedback(false)}
  }else feedback(false)
 }finally{button.disabled=false}
}
// Store files in a standards-compliant ZIP without modifying the original bytes.
const zipCrcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function zipCrc(bytes){let crc=0xffffffff;for(const byte of bytes)crc=zipCrcTable[(crc^byte)&255]^(crc>>>8);return (crc^0xffffffff)>>>0}
function safeDownloadName(value,fallback='Card',maxLength=120){return (String(value||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').trim().replace(/^[. ]+|[. ]+$/g,'').slice(0,maxLength)||fallback)}
function blobExtension(blob){
 const mime=blob.type.toLowerCase().split(';')[0],types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','image/bmp':'bmp','image/tiff':'tiff','image/svg+xml':'svg','image/heic':'heic','image/heif':'heif','image/x-icon':'ico','image/vnd.microsoft.icon':'ico','application/pdf':'pdf','text/plain':'txt'};
 return types[mime]||(/\.([a-z0-9]{1,8})$/i.exec(blob.name||'')?.[1])||(/^image\/([a-z0-9]+)$/.exec(mime)?.[1])||'bin'
}
function fileEntry(title,blob){const ext=blobExtension(blob),stem=safeDownloadName(title).replace(new RegExp('\\.'+ext+'$','i'),'');return {name:(stem||'Card')+'.'+ext,blob}}
function textFile(title,text){return fileEntry(title||'Card',new Blob([[title,text].filter(Boolean).join('\n\n')],{type:'text/plain;charset=utf-8'}))}
function characterDownloadFile(node){const title=node.title||node.imageLabels[0]||'Image';return node.images[0]?fileEntry(title,node.images[0]):textFile(node.title,node.text)}
function pageDownloadFile(page){
 const blob=page.pdf||page.image||page.preview;
 return blob?fileEntry(page.title||'Page',blob):textFile(page.title||'Page',page.text)
}
async function chapterDownloadFile(project){
 const panels=panelOrderFor(project);
 return panels.some(key=>project.panels[key].length)?fileEntry(project.title,await buildComicPdf(project,panels)):textFile(project.title,'')
}
async function buildDownloadZip(files){
 if(!files.length||files.length>65535)throw Error('Invalid ZIP file count');
 const encoder=new TextEncoder(),entries=[],central=[],parts=[];let offset=0,centralSize=0;
 for(let i=0;i<files.length;i++){
  const {name,blob:asset}=await files[i],blob=await requireBlob(asset);
  const filename=encoder.encode(String(i+1).padStart(String(files.length).length,'0')+' - '+safeDownloadName(name,'Card',160));
  if(blob.size>0xffffffff||offset+blob.size+filename.length+30>0xffffffff)throw Error('ZIP too large');
  const bytes=new Uint8Array(await readBytes(blob)),crc=zipCrc(bytes);
  const local=new Uint8Array(30),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,filename.length,true);
  const record=new Uint8Array(46),r=new DataView(record.buffer);r.setUint32(0,0x02014b50,true);r.setUint16(4,20,true);r.setUint16(6,20,true);r.setUint16(8,0x800,true);r.setUint16(14,33,true);r.setUint32(16,crc,true);r.setUint32(20,bytes.length,true);r.setUint32(24,bytes.length,true);r.setUint16(28,filename.length,true);r.setUint32(42,offset,true);
  parts.push(local,filename,blob);central.push(record,filename);entries.push(filename);offset+=30+filename.length+blob.size;centralSize+=46+filename.length;
 }
 if(offset+centralSize+22>0xffffffff)throw Error('ZIP too large');
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:'application/zip'})
}
function saveDownload({name,blob}){
 if(!cloudLoaded||!blob||brokenBlobs.has(blob))throw Error('Download unavailable');
 const url=URL.createObjectURL(blob),a=create('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function runDownload(button,makeFile,busy=false){
 if(!cloudLoaded||button.disabled)return;button.disabled=true;const generation=accessGeneration;
 if(busy)setBusy('Preparing downloads…');
 try{const result=makeFile(),file=result?.then?await result:result;if(generation===accessGeneration&&cloudLoaded){const blob=await requireBlob(file.blob);if(generation===accessGeneration&&cloudLoaded){saveDownload({...file,blob});feedback(true)}}}catch(error){console.warn(error);if(generation===accessGeneration)feedback(false)}
 finally{button.disabled=false;if(busy)clearBusy()}
}
function singleDownloadButton(makeFile,busy=false){
 const button=makeButton('download','Download card','circle small card-download',()=>runDownload(button,makeFile,busy));button.title='Download card';return button
}
function transferRow(pill,makeFile,busy=false){const row=create('div','card-transfer-row');row.append(pill,singleDownloadButton(makeFile,busy));return row}
function downloadAllButton(makeFiles,name,count){
 const button=makeButton('download','Download all','circle download-all',()=>runDownload(button,async()=>({name:safeDownloadName(name,'Cards')+'.zip',blob:await buildDownloadZip(await makeFiles())}),true));
 button.title='Download all cards on this page';button.disabled=!count;return button
}
// Move, rather than clone, an existing image. A source with its own notes or
// children stays intact. Empty image-only cards are removed after a move.
async function commitVault(next){await persistVaultTree(next)}
function treeChange(roots,path,fn){
 let found=false;const result=roots.map(root=>{if(root.id!==path[0])return root;found=true;return transformNode(root,path,1,fn)});
 if(!found)throw Error('Card unavailable');return result
}
function treeRemove(roots,path){
 return path.length===1?roots.filter(c=>c.id!==path[0]):treeChange(roots,path.slice(0,-1),c=>({...c,children:c.children.filter(n=>n.id!==path.at(-1))}))
}
function treeAppend(roots,parent,card){
 return parent.length?treeChange(roots,parent,c=>({...c,children:[...c.children,card]})):[...roots,card]
}
function orderedRoots(roots){return roots.map((c,i)=>c.galleryOrder===i?c:{...c,galleryOrder:i})}
function moveVaultCard(source,parent,{back=false,group=characterGroup}={}){
 return queue(async()=>{if(pathKey(source.slice(0,-1))===pathKey(parent))return;
  const result=pasteVaultCard({cut:true,source:{kind:'character',path:source}},parent,null,group);
  await persistVaultTree(result.next);if(back)activePath=[...parent];selectedCard=result.selection;render();if(back)window.scrollTo(0,0);feedback(true)
 }).catch(error=>{console.warn('Move card:',error);render();feedback(false)})
}
function moveVaultImage(source,target){
 if(!source.path||source.key===pathKey(target.path))return;
 queue(async()=>{
  const original=getNode(source.path);if(!original||original.images[source.index]!==source.blob)throw Error('Image no longer available');
  if(target.kind==='card'&&!getNode(target.path))throw Error('Destination unavailable');
  const sameParent=target.kind==='background'&&pathKey(source.path.slice(0,-1))===pathKey(target.path);
  let next=characters;
  if(sameParent&&original.images.length===1&&!hasText(original)){
   // Move the whole image-only card to the end without discarding its children.
   next=treeAppend(treeRemove(next,source.path),target.path,original)
  }else{
   const remaining=original.images.filter((_,i)=>i!==source.index),labels=original.imageLabels.filter((_,i)=>i!==source.index);
   if(!remaining.length&&!hasText(original)&&!original.children.length)next=treeRemove(next,source.path);
   else next=treeChange(next,source.path,c=>({...c,images:remaining,imageLabels:labels}));
   if(target.kind==='card')next=treeChange(next,target.path,c=>attachImages(c,[source.blob],[source.label||'']));
   else next=treeAppend(next,target.path,target.path.length?newCard([source.blob],[source.label]):rootCard([source.blob],[source.label]))
  }
  await commitVault(orderedRoots(next));render();feedback(true)
 }).catch(error=>{console.warn(error);feedback(false)})
}
// Comic library: one independent, ordered page collection per panel.
const PANELS=['original','outline','scripts','layout','drafts','background','completed'];
const PANEL_NAMES={original:'Original',outline:'Outline',layout:'Layout',scripts:'Scripts',drafts:'Drafts',background:'Background',completed:'Completed'};
function panelOrderFor(p){
 const order=['original'];
 for(const key of [...(Array.isArray(p?.panelOrder)?p.panelOrder:[]),...PANELS]){
  const normalized=key==='full'?'completed':key;
  if(PANELS.includes(normalized)&&!order.includes(normalized))order.push(normalized)
 }
 return order
}
// Migrate old saved panel orders once. New manual rearrangements are preserved.
function migratedPanelOrder(p){
 const order=panelOrderFor(p);
 if(p.panelOrderVersion!==2&&order.indexOf('scripts')>order.indexOf('layout')){
  order.splice(order.indexOf('scripts'),1);
  order.splice(order.indexOf('layout'),0,'scripts')
 }
 return order
}
function emptyPanels(){return Object.fromEntries(PANELS.map(key=>[key,[]]))}
let comics=[],workspaceMode='vault',sidebarOpen=false,activeComicId=null,comicPanel='original',comicEditMode=false,comicPageId=null,comicPickerTarget=null,comicEditTarget=null,comicDeleteTarget=null,pdfEnginePromise=null,busyCount=0;
const comicEditor=q('comicEditorDialog'),comicInput=q('comicInput'),drawer=q('sidebar'),categoryDialog=q('categoryDialog');
let importChoice=null;
function setBusy(message){busyCount++;q('busyMessage').textContent=message;q('busy').classList.add('show')}
function clearBusy(){busyCount=Math.max(0,busyCount-1);if(!busyCount)q('busy').classList.remove('show')}
function comicStore(records,remove=false){return persist(records,remove,'comics')}
function projectById(id){return comics.find(c=>c.id===id)}
// A single private notebook per connected comic. Legacy distinct texts are
// combined without deleting any note or repeating identical notes.
function mergeSharedNotes(...sources){
 const seen=new Set(),parts=[];
 const add=value=>{if(typeof value==='string'&&value.trim()&&!seen.has(value.trim())){seen.add(value.trim());parts.push(value)}};
 for(const source of sources){
  if(typeof source==='string'){add(source);continue}
  if(!source||typeof source!=='object')continue;
  for(const key of ['shared',...PANELS,'full',...Object.keys(source)])add(source[key])
 }
 return parts.join('\n\n')
}
function newProject(title='Untitled'){return {id:uid(),title,createdAt:Date.now(),connectedSchema:2,panelOrderVersion:2,panelOrder:[...PANELS],panels:emptyPanels(),sectionTitles:{},notes:{shared:''}}}
function normalizeProject(p){
 const panels=emptyPanels();
 for(const key of PANELS)if(Array.isArray(p.panels?.[key]))panels[key]=[...p.panels[key]];
 // Full was the previous final-art category. Preserve its contents in Completed.
 if(Array.isArray(p.panels?.full)){
  const ids=new Set(panels.completed.map(page=>page.id));
  panels.completed.push(...p.panels.full.filter(page=>!ids.has(page.id)))
 }
 const sectionTitles={};
 for(const key of PANELS){
  if(typeof p.sectionTitles?.[key]==='string')sectionTitles[key]=p.sectionTitles[key];
  else if(panels[key].length)sectionTitles[key]=String(p.title||PANEL_NAMES[key])
 }
 return {...p,connectedSchema:2,panelOrderVersion:2,title:String(p.title||'Untitled'),panelOrder:migratedPanelOrder(p),panels,sectionTitles,notes:{shared:mergeSharedNotes(p.notes)}}
}
function sharedComic(){return projectById(activeComicId)||comics[0]||null}
function sectionTaken(p,key){return !!p&&(Object.prototype.hasOwnProperty.call(p.sectionTitles||{},key)||!!p.panels?.[key]?.length)}
function sectionTitle(p,key){return p?.sectionTitles?.[key]||PANEL_NAMES[key]}
function assignedSections(p){return p?panelOrderFor(p).filter(key=>sectionTaken(p,key)):[]}
function sectionPreview(p,key){for(const page of p.panels[key])if(page.preview||page.image)return page.preview||page.image;return null}
function chapterPreview(p){for(const key of panelOrderFor(p)){const preview=sectionPreview(p,key);if(preview)return preview}return null}
function defaultChapterPanel(p){return sectionTaken(p,'original')?'original':assignedSections(p)[0]||'original'}
function nextChapterTitle(extra=[]){
 const used=new Set([...comics.map(p=>p.title),...extra].map(t=>String(t).trim().toLowerCase()));
 let n=1;while(used.has('chapter '+n))n++;return 'Chapter '+n
}
function orderedChapters(items,beforeAll=items.filter(p=>p.beforeAllCharacters===true).length){return items.map((p,i)=>({...p,galleryOrder:i,beforeAllCharacters:i<beforeAll}))}
function setSidebar(open){sidebarOpen=open;document.body.classList.toggle('sidebar-open',open);drawer.hidden=!open;q('sidebarScrim').hidden=!open;renderSidebar()}
function toggleSidebar(){setSidebar(!sidebarOpen)}
function renderSidebar(){
 drawer.replaceChildren();pruneAssetJobs();const top=create('div','sidebar-top');const label=create('strong');label.textContent='Library';top.append(label,makeButton('x','Close sidebar','circle small',()=>setSidebar(false)));drawer.append(top);
 const vault=makeButton('cards','Character Library','drawer-nav',()=>{workspaceMode='vault';characterGroup=null;activePath=[];setSidebar(false);render();window.scrollTo(0,0)});vault.append(document.createTextNode('Character Library'));
 const library=makeButton('book','Comic library','drawer-nav',()=>{workspaceMode='comics';activeComicId=null;setSidebar(false);render()});library.append(document.createTextNode('Comic library'));
 vault.classList.toggle('selected',workspaceMode==='vault');library.classList.toggle('selected',workspaceMode!=='vault');drawer.append(vault,library);
 const line=create('div','drawer-divider');drawer.append(line);
 const list=create('div','drawer-projects');list._orderScope={comic:'chapters',sidebar:true};
 for(const p of comics){
  const row=create('div','drawer-project');row.dataset.cardKey=p.id;row.dataset.comicTarget='true';row._comicTarget={kind:'chapter',projectId:p.id};wireClipboardCard(row,row._comicTarget);
  const grip=makeButton('grip','Drag to reorder '+p.title,'circle small grab-handle');
  wireReorderGrip(grip,row);wireReorderGrip(row,row,{surface:true});
  const open=create('button','drawer-project-open');open.type='button';const preview=chapterPreview(p);
  if(preview){const img=create('img');durableImageSource(img,preview);img.alt='';img.draggable=false;open.append(img)}else{const symbol=create('span','drawer-file');symbol.innerHTML=icon('file');open.append(symbol)}
  const label=create('div','drawer-section-label'),title=create('div','drawer-section-type');title.textContent=p.title;label.append(title);open.append(label);open.setAttribute('aria-label','Open '+p.title);
  open.addEventListener('click',()=>{setSidebar(false);openComic(p.id)});
  const actions=create('div','drawer-project-actions');actions.append(makeButton('edit','Rename '+p.title,'circle small',()=>showComicEditor({kind:'chapter',projectId:p.id})),makeButton('trash','Delete '+p.title,'circle small danger',()=>askComicDelete({kind:'chapter',projectId:p.id})));
  row.append(grip,open,actions);list.append(row)
 }
 drawer.append(list);
 const drop=makeButton('upload','Import PDF','drawer-import',()=>pickComic({kind:'library'}));drop.append(document.createTextNode('Drop PDFs here'));drawer.append(drop);
 
}
q('sidebarScrim').addEventListener('click',()=>setSidebar(false));
function goComicLibrary(){workspaceMode='comics';activeComicId=null;comicPageId=null;render();window.scrollTo(0,0)}
function openComic(id,key){const p=projectById(id);if(!p)return;workspaceMode='comic';activeComicId=p.id;comicPanel=PANELS.includes(key)?key:defaultChapterPanel(p);comicEditMode=false;comicPageId=null;render();window.scrollTo(0,0)}
function projectTitle(p){const el=create(canEdit()?'button':'div','comic-title'+(canEdit()?' chapter-title-button':''));el.textContent=p.title;el.title=p.title;if(canEdit()){el.type='button';el.setAttribute('aria-label','Rename '+p.title);el.addEventListener('click',()=>showComicEditor({kind:'chapter',projectId:p.id}))}return el}
function pickComic(target){comicPickerTarget=target;comicInput.click()}
comicInput.addEventListener('change',()=>{const files=Array.from(comicInput.files||[]),target=comicPickerTarget;comicInput.value='';comicPickerTarget=null;if(target)requestComicImport(files,target)});
function fileTitle(file){return (file.name||'Page').replace(/\.[^.]+$/,'').trim()||'Page'}
const isPdf=file=>file?.type==='application/pdf'||/\.pdf$/i.test(file?.name||'');
function pageFromImage(blob,title){return {id:uid(),kind:'image',title,text:'',image:blob,preview:blob}}
function pageFromText(title,text){return {id:uid(),kind:'text',title,text}}
function makeComicCard({record,preview,title,text='',category='',scope,onOpen,onAdd,onEdit,onDelete}){
 const card=create('article','vault-card');card.dataset.cardKey=record.id;card._comicTarget=scope;card.dataset.comicTarget='true';wireClipboardCard(card,scope);
 const frame=create('div','card-frame'),value=text||title||'';
 const pill=makeButton('copy',preview?'Copy preview':'Copy text','copy-pill');pill.disabled=!preview&&!value;
 let titleImage=null;
 if(preview){
  frame.classList.add('has-preview');const image=create('div','comic-card-image'),img=create('img');titleImage=img;durableImageSource(img,preview);img.alt=title;img.draggable=false;image.append(img);frame.append(image);if(category||scope.kind==='chapter'||canEdit()){image.classList.add('open-document-preview');image.addEventListener('click',onOpen)}
  if(text)frame.append(blockText({title,text},true,onEdit,canEdit()?onOpen:null))
 }else{
  const content=scope.kind==='chapter'?makeButton('body','Open '+title,'block-content',onOpen):blockText({title,text},false,onEdit,canEdit()?onOpen:null);
  if(scope.kind==='chapter')content.replaceChildren();
  if(!title&&!text){const i=create('span','file-placeholder');i.innerHTML=icon('file');content.append(i)}frame.append(content)
 }
 addCardTitle(frame,title||'Page',category,titleImage);
 frame.append(makeButton('trash','Delete card','circle small card-delete danger',onDelete));
 pill.addEventListener('click',()=>preview?copyImage(preview,pill):copyText(value,pill));
 const actions=create('div','card-actions'),grip=makeButton('grip','Drag to reorder card','circle small grab-handle'),locked=(scope.kind==='page'||scope.kind==='section')&&scope.panel==='original';
 if(locked){grip.disabled=true;grip.setAttribute('aria-label','Original page order is locked')}else{wireReorderGrip(grip,card);wireReorderGrip(card,card,{surface:true})}
 actions.append(grip,makeButton('imagePlus','Add pages','circle small',onAdd),makeButton('arrow','Open','circle small open-sheet',onOpen),makeButton('edit','Edit','circle small',onEdit));
 card.append(frame,transferRow(pill,()=>scope.kind==='chapter'?chapterDownloadFile(record):pageDownloadFile(record),scope.kind==='chapter'),actions);return card
}
function renderComicLibrary(){
 app.setAttribute('aria-label','Comic library');app.append(toolbar(null,makeButton('upload','Import PDF or images','circle',()=>pickComic({kind:'library'})),makeButton('plus','New chapter','circle',requestNewSection),downloadAllButton(async()=>{const files=[];for(const project of comics)files.push(await chapterDownloadFile(project));return files},'Comic library',comics.length)));
 const heading=create('div','library-heading');heading.textContent='Comic library';app.append(heading);
 if(!comics.length){const empty=create('div','comic-empty');empty.append(makeButton('upload','Import PDFs','circle large',()=>pickComic({kind:'library'})));app.append(empty);return}
 const grid=create('div','gallery');grid._orderScope={comic:'chapters'};
 for(const p of comics)grid.append(makeComicCard({record:p,preview:chapterPreview(p),title:p.title,scope:{kind:'chapter',projectId:p.id},onOpen:()=>openComic(p.id),onAdd:()=>pickComic({kind:'chapter',projectId:p.id}),onEdit:()=>showComicEditor({kind:'chapter',projectId:p.id}),onDelete:()=>askComicDelete({kind:'chapter',projectId:p.id})}));
 app.append(grid)
}
function panelPills(p){
 const group=create('div','panel-pills');group.setAttribute('role','tablist');group.setAttribute('aria-label','Comic sections');
 group._orderScope={comic:'tabs',projectId:p.id};
 for(const key of panelOrderFor(p)){
  const tab=create('button','panel-pill');tab.type='button';tab.dataset.cardKey=key;tab.textContent=PANEL_NAMES[key];tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(comicPanel===key));tab.classList.toggle('selected',comicPanel===key);tab.classList.toggle('unassigned',!sectionTaken(p,key));
  if(key!=='original'&&canEdit()){tab.classList.add('reorderable-tab');wireReorderGrip(tab,tab,{tab:true})}
  tab.addEventListener('click',()=>{if(tab._dragClickUntil>Date.now())return;comicPanel=key;comicPageId=null;render();window.scrollTo(0,0)});
  group.append(tab)
 }
 const center=create('div','panel-switcher');center.append(group);return center
}
function movePanelToIndex(projectId,from,index){
 if(from==='original')return;queue(async()=>{
  await updateComic(projectId,p=>{
   const order=panelOrderFor(p),fromIndex=order.indexOf(from);index=Math.max(1,Math.min(order.length-1,index));
   if(fromIndex<1||index===fromIndex)return p;
   order.splice(fromIndex,1);order.splice(index,0,from);return {...p,panelOrder:order}
  });render()
 }).catch(()=>feedback(false))
}
function movePanel(projectId,from,to){
 if(from==='original'||to==='original'||from===to)return;
 queue(async()=>{
  await updateComic(projectId,p=>{
   const next=panelOrderFor(p),a=next.indexOf(from),b=next.indexOf(to);if(a<1||b<1)return p;
   next.splice(a,1);next.splice(b,0,from);return {...p,panelOrder:next}
  });render()
 }).catch(()=>feedback(false))
}
function movePanelContents(p,from,to){
 if(from==='original'||from===to||!PANELS.includes(to)||sectionTaken(p,to))return;
 queue(async()=>{
  await updateComic(p.id,current=>{
   if(sectionTaken(current,to)||!sectionTaken(current,from))return current;
   const sectionTitles={...current.sectionTitles,[to]:sectionTitle(current,from)};delete sectionTitles[from];
   return {...current,sectionTitles,panels:{...current.panels,[from]:[],[to]:current.panels[from]}}
  });
  comicPanel=to;comicPageId=null;render();feedback(true)
 }).catch(()=>feedback(false))
}
function moveContentsSelect(p){
 const select=create('select','export-select move-pages-select editor-only');select.setAttribute('aria-label','Move document to another free section');
 const placeholder=create('option');placeholder.value='';placeholder.textContent='Move pages…';select.append(placeholder);
 for(const key of panelOrderFor(p)){if(key===comicPanel)continue;const option=create('option');option.value=key;option.textContent='To '+PANEL_NAMES[key];option.disabled=sectionTaken(p,key);select.append(option)}
 select.value='';select.addEventListener('change',()=>{const to=select.value;select.value='';if(to)movePanelContents(p,comicPanel,to)});return select
}
function exportSelect(p){
 const select=create('select','export-select editor-only');select.setAttribute('aria-label','Download PDF');
 for(const [v,label] of [['','↓ PDF'],['panel','Current panel'],['all','All panels']]){const opt=create('option');opt.value=v;opt.textContent=label;select.append(opt)}
 select.value='';select.addEventListener('change',()=>{const choice=select.value;select.value='';if(choice)exportComic(p.id,choice==='all'?panelOrderFor(p):[comicPanel])});return select
}
function comicPanelControls(p){
 const controls=create('div','comic-controls');
 controls.append(makeButton('upload','Add PDF or images','circle small',()=>pickComic({kind:'panel',projectId:p.id,panel:comicPanel})),makeButton('plus','Add text page','circle small',()=>showComicEditor({kind:'page',projectId:p.id,panel:comicPanel})),makeButton(comicEditMode?'check':'edit',comicEditMode?'Read pages':'Edit page order','circle small',()=>{comicEditMode=!comicEditMode;comicPageId=null;render()}),exportSelect(p));if(comicEditMode&&!comicPageId&&sectionTaken(p,comicPanel)){if(comicPanel!=='original'&&p.panels[comicPanel].length)controls.append(moveContentsSelect(p));controls.append(makeButton('trash','Delete current section','circle small danger',()=>askComicDelete({kind:'section',projectId:p.id,panel:comicPanel})))}return controls
}
function renderPageBody(page,large=true){
 const paper=create('div','reader-page');paper.dataset.readerPage=page.id;
 if(page.preview||page.image){
  const image=create('img','reader-art');durableImageSource(image,page.preview||page.image);image.alt=page.title||'Page';image.loading='lazy';image.draggable=false;if(page.width&&page.height){image.width=Math.round(page.width);image.height=Math.round(page.height)}paper.append(image);
  
 }else if(page.pdf){
  if(brokenBlobs.has(page.pdf)){const image=create('img','reader-art');showMissingImage(image);paper.append(image)}else{
   const embed=create('object','reader-embed');embed.type='application/pdf';paper.append(embed);
   const epoch=cloudEpoch;whenAssetVisible(embed,()=>{requireBlob(page.pdf).then(blob=>{if(epoch===cloudEpoch&&embed.isConnected)embed.data=objectUrl(blob)}).catch(()=>{if(epoch===cloudEpoch&&embed.isConnected){const image=create('img','reader-art');showMissingImage(image);embed.replaceWith(image)}})})
  }
 }
 if(page.text||(!page.preview&&!page.image&&!page.pdf)){
  const manuscript=create('div','manuscript-paper');if(page.title){const title=create('h3');title.textContent=page.title;manuscript.append(title)}const body=create('div');body.textContent=page.text||'';manuscript.append(body);paper.append(manuscript)
 }
 const tools=create('div','reader-page-tools');if(page.pdf&&large)tools.append(makeButton('file','Open original PDF page','circle small',()=>openPdfBlob(page.pdf)));tools.append(singleDownloadButton(()=>pageDownloadFile(page)));paper.append(tools);
 return paper
}
function renderComic(){
 const p=projectById(activeComicId);if(!p){workspaceMode='comics';renderComicLibrary();return}
 const pages=p.panels[comicPanel],page=pages.find(x=>x.id===comicPageId);
 app.setAttribute('aria-label',p.title+' '+PANEL_NAMES[comicPanel]);
 const back=makeButton('back','Back','circle',()=>{if(comicPageId){comicPageId=null;render()}else goComicLibrary()});
 const bar=toolbar(back,comicPanelControls(p),downloadAllButton(()=>pages.map(pageDownloadFile),p.title+' - '+PANEL_NAMES[comicPanel],pages.length));bar.classList.add('comic-toolbar');
 const [nav,actions]=bar.children,title=projectTitle(p);nav.append(title);
 bar.insertBefore(panelPills(p),actions);app.append(bar);
 if(page||!comicEditMode||!pages.length){renderReadingWorkspace(p,pages,page?.id||null);return}
 const grid=create('div','gallery');grid._orderScope={comic:'pages',projectId:p.id,panel:comicPanel};
 for(const page of pages)grid.append(makeComicCard({record:page,preview:page.preview||page.image,title:page.title,text:page.text,scope:{kind:'page',projectId:p.id,panel:comicPanel,pageId:page.id},onOpen:()=>{comicPageId=page.id;render()},onAdd:()=>pickComic({kind:'panel',projectId:p.id,panel:comicPanel,afterId:comicPanel==='original'?null:page.id}),onEdit:()=>showComicEditor({kind:'page',projectId:p.id,panel:comicPanel,pageId:page.id}),onDelete:()=>askComicDelete({kind:'page',projectId:p.id,panel:comicPanel,pageId:page.id})}));
 renderEditingWorkspace(p,grid,pages)
}
async function openPdfBlob(asset){
 if(brokenBlobs.has(asset))return;
 const generation=accessGeneration,tab=window.open('about:blank','_blank');
 if(!tab){feedback(false);return}tab.opener=null;
 try{const blob=await requireBlob(asset);if(generation!==accessGeneration||!cloudLoaded){tab.close();return}
  const url=URL.createObjectURL(blob);tab.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch(error){tab.close();if(generation===accessGeneration)feedback(false)}
}
async function updateComic(id,fn){const p=projectById(id);if(!p)throw Error('Comic unavailable');const next=fn(p);await comicStore([next]);comics=comics.map(c=>c.id===id?next:c)}
function reorderComics(grid,scope,keys){
 if(scope.comic==='pages'&&scope.panel==='original'){render();return}
 queue(async()=>{
  if(scope.comic==='character-groups'){
   await commitComicCollection(reorderCharacterGroups(comics,keys));
   renderSidebar();if(!grid.isConnected)render();return
  }
  if(scope.comic==='chapters'){
   await commitComicCollection(orderedChapters(orderByKeys(comics,keys,p=>p.id)));
   if(scope.sidebar){
    const other=Array.from(app.children).find(n=>['chapters','character-groups'].includes(n._orderScope?.comic));
    if(other){
     const order=other._orderScope.comic==='character-groups'?characterGroupsFor(comics).map(g=>g.key):keys;
     for(const row of orderByKeys(Array.from(other.children),order,n=>n.dataset.cardKey))other.append(row)
    }
   }else renderSidebar();
   if(!grid.isConnected)render();return
  }
  if(scope.comic==='tabs')await updateComic(scope.projectId,p=>({...p,panelOrder:panelOrderFor({...p,panelOrder:keys})}));
  else await updateComic(scope.projectId,p=>({...p,panels:{...p.panels,[scope.panel]:orderByKeys(p.panels[scope.panel],keys,c=>c.id)}}));
  renderSidebar();if(!grid.isConnected)render()
 }).catch(()=>{render();feedback(false)})
}
// The Character Library uses the same chapter IDs and project records as the
// Comic Library. Editing membership updates only the root cards' chapter tags.
function showCharacterChapterEditor(projectId,{isNew=false,all=false}={}){
 if(!canEdit())return;
 if(all&&!comics.length){isNew=true;all=false}
 const id=all?comics[0]?.id:projectId;
 showComicEditor({kind:'chapter',projectId:id,isNew,fromCharacterLibrary:true,assignmentsOnly:all})
}
function draftChapterMembers(target,id){
 if(!target.memberDrafts)target.memberDrafts=new Map();
 if(!target.memberDrafts.has(id))target.memberDrafts.set(id,new Set(id?characters.filter(c=>chapterIdsOf(c).includes(id)).map(c=>c.id):[]));
 return target.memberDrafts.get(id)
}
function renderChapterMemberList(target){
 const list=q('chapterMemberOptions'),selected=draftChapterMembers(target,target.isNew?null:target.projectId);list.replaceChildren();
 for(const card of characters){
  const label=create('label','chapter-assignment'),check=create('input');check.type='checkbox';check.checked=selected.has(card.id);
  check.addEventListener('change',()=>{if(check.checked)selected.add(card.id);else selected.delete(card.id)});
  const name=create('span');name.textContent=card.title||card.imageLabels?.[0]||'Untitled card';label.append(check,name);list.append(label)
 }
 if(!characters.length){const empty=create('span','chapter-members-empty');empty.textContent='No characters yet';list.append(empty)}
}
function configureChapterMembers(target){
 const panel=q('chapterMemberPanel'),selectField=q('chapterMemberSelectField'),select=q('chapterMemberSelect');
 panel.hidden=!target.fromCharacterLibrary;selectField.hidden=!target.assignmentsOnly;
 select.replaceChildren();q('chapterMemberOptions').replaceChildren();
 if(panel.hidden)return;
 if(target.assignmentsOnly){
  for(const project of comics){const option=create('option');option.value=project.id;option.textContent=project.title;select.append(option)}
  select.value=target.projectId
 }
 renderChapterMemberList(target)
}
q('chapterMemberSelect').addEventListener('change',()=>{
 const target=comicEditTarget,id=q('chapterMemberSelect').value;
 if(!target?.assignmentsOnly||!projectById(id))return;
 target.projectId=id;renderChapterMemberList(target)
});
function setChapterMembers(roots,id,selected){
 return roots.map(card=>{
  const raw=Array.isArray(card.chapterIds)?card.chapterIds:[],has=raw.includes(id),wanted=selected.has(card.id);
  if(has===wanted)return card;
  return {...card,chapterIds:wanted?[...raw,id]:raw.filter(v=>v!==id)}
 })
}
async function saveCharacterChapter(target,title){
 let nextCharacters=characters,nextComics=comics;
 if(target.isNew){
  const project=newProject(title);nextComics=orderedChapters([...comics,project]);
  nextCharacters=setChapterMembers(nextCharacters,project.id,draftChapterMembers(target,null))
 }else if(target.assignmentsOnly){
  for(const [id,selection] of target.memberDrafts||[])if(projectById(id))nextCharacters=setChapterMembers(nextCharacters,id,selection)
 }else{
  if(!projectById(target.projectId))throw Error('Chapter unavailable');
  nextComics=comics.map(p=>p.id===target.projectId?{...p,title}:p);
  nextCharacters=setChapterMembers(nextCharacters,target.projectId,draftChapterMembers(target,target.projectId))
 }
 await saveMutation(nextCharacters,nextComics);characters=nextCharacters;comics=nextComics;
 workspaceMode='vault';characterGroup=null;activePath=[];activeComicId=null;comicPageId=null;selectedCard=null
}
function showComicEditor(target){
 if(!canEdit())return;
 comicEditTarget={...target};const project=projectById(target.projectId),page=project?.panels[target.panel]?.find(x=>x.id===target.pageId);
 q('comicTitleInput').value=target.kind==='chapter'?(target.isNew?nextChapterTitle():project?.title||''):target.kind==='section'?sectionTitle(project,target.panel):page?.title||'';
 q('comicTitleInput').placeholder=target.kind==='chapter'?'Chapter title':'Title';
 q('comicTitleInput').maxLength=160;q('comicTitleInput').required=target.kind==='chapter'&&!target.assignmentsOnly;
 q('comicTitleField').hidden=!!target.assignmentsOnly;configureChapterMembers(comicEditTarget);
 q('comicTextInput').value=page?.text||'';q('comicTextField').hidden=target.kind!=='page';comicEditor.showModal();(target.assignmentsOnly?q('chapterMemberSelect'):q('comicTitleInput')).focus()
}
q('cancelComicEditor').addEventListener('click',()=>comicEditor.close());
q('comicEditorForm').addEventListener('submit',event=>{
 event.preventDefault();const target=comicEditTarget;if(!target||!canEdit())return;
 const rawTitle=q('comicTitleInput').value.trim();if(target.kind==='chapter'&&!target.assignmentsOnly&&!rawTitle){q('comicTitleInput').focus();return}
 const title=rawTitle||(target.kind==='section'?PANEL_NAMES[target.panel]:'Untitled'),text=q('comicTextInput').value;
 q('saveComicEditor').disabled=true;
 queue(async()=>{
  if(target.kind==='chapter'){
   if(target.fromCharacterLibrary)await saveCharacterChapter(target,title);
   else if(target.isNew){const p=newProject(title);await commitComicCollection(orderedChapters([...comics,p]));workspaceMode='comics';activeComicId=null;comicPageId=null}
   else await updateComic(target.projectId,p=>({...p,title}));
  }else if(target.kind==='section'){
   await updateComic(target.projectId,p=>({...p,sectionTitles:{...p.sectionTitles,[target.panel]:title}}))
  }else await updateComic(target.projectId,p=>{const pages=p.panels[target.panel];return {...p,sectionTitles:{...p.sectionTitles,[target.panel]:sectionTaken(p,target.panel)?sectionTitle(p,target.panel):PANEL_NAMES[target.panel]},panels:{...p.panels,[target.panel]:target.pageId?pages.map(page=>page.id===target.pageId?{...page,title,text}:page):[...pages,pageFromText(title,text)]}}});
  comicEditor.close();render();feedback(true)
 }).catch(()=>feedback(false)).finally(()=>q('saveComicEditor').disabled=false)
});
function askComicDelete(target){if(!canEdit())return;comicDeleteTarget={...target};deletion=null;const message=q('confirmMessage');message.textContent=target.kind==='chapter'?'Delete '+(projectById(target.projectId)?.title||'chapter')+' and all its sections?':'';message.hidden=target.kind!=='chapter';confirm.showModal();q('cancelDelete').focus()}
async function removeComicTarget(target){
 if(target.kind==='chapter'){
  // Only this chapter and its private notebook are removed.
  const key=sharedNoteKey(target.projectId);clearTimeout(noteTimers.get(key));noteTimers.delete(key);noteDrafts.delete(key);
  const nextComics=orderedChapters(comics.filter(p=>p.id!==target.projectId)),nextCharacters=characters.map(c=>removeChapterMembership(c,target.projectId));
   await saveMutation(nextCharacters,nextComics);characters=nextCharacters;comics=nextComics;
  if(activeComicId===target.projectId){activeComicId=null;comicPageId=null;workspaceMode='comics'}
 }else if(target.kind==='section'){
  await updateComic(target.projectId,p=>{const sectionTitles={...p.sectionTitles};delete sectionTitles[target.panel];
   return {...p,sectionTitles,panels:{...p.panels,[target.panel]:[]}}
  });
  if(activeComicId===target.projectId&&comicPanel===target.panel)comicPageId=null
 }else await updateComic(target.projectId,p=>({...p,panels:{...p.panels,[target.panel]:p.panels[target.panel].filter(c=>c.id!==target.pageId)}}))
}
let pdfRuntimePromise=null;
async function ensurePdfRuntime(){
 if(window.PDFLib&&q('pdfjsModule')&&q('pdfjsWorker'))return;
 if(!pdfRuntimePromise)pdfRuntimePromise=(async()=>{
  const response=await fetch('./assets/pdf-runtime.txt',{cache:'force-cache'});if(!response.ok)throw Error('PDF runtime could not load');
  const source=new DOMParser().parseFromString(await response.text(),'text/html');
  for(const id of ['pdfLibBundle','pdfjsModule','pdfjsWorker']){
   if(q(id))continue;const element=source.getElementById(id);if(!element?.textContent)throw Error('PDF runtime is incomplete');
   const script=document.createElement('script');script.id=id;if(id!=='pdfLibBundle')script.type='application/octet-stream';script.textContent=element.textContent;document.head.append(script)
  }
  if(!window.PDFLib)throw Error('PDF library unavailable')
 })().catch(error=>{pdfRuntimePromise=null;throw error});
 return pdfRuntimePromise
}
function base64Blob(id,type){
 const encoded=q(id).textContent.trim(),bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));return new Blob([bytes],{type})
}
async function getPdfEngine(){
 if(!pdfEnginePromise)pdfEnginePromise=(async()=>{
  const moduleUrl=URL.createObjectURL(base64Blob('pdfjsModule','text/javascript')),workerUrl=URL.createObjectURL(base64Blob('pdfjsWorker','text/javascript'));
  const lib=await import(moduleUrl);lib.GlobalWorkerOptions.workerSrc=workerUrl;return lib
 })().catch(error=>{pdfEnginePromise=null;throw error});
 return pdfEnginePromise
}
async function canvasBlob(canvas,type='image/jpeg',quality=.94){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Image encoding failed')),type,quality))}
async function pdfPagePreview(page){
 const base=page.getViewport({scale:1}),scale=Math.min(3,1800/Math.max(base.width,base.height)),viewport=page.getViewport({scale});
 const canvas=create('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 const ctx=canvas.getContext('2d',{alpha:false});await page.render({canvasContext:ctx,canvas,viewport,background:'#ffffff'}).promise;
 const blob=await canvasBlob(canvas);canvas.width=canvas.height=1;return blob
}
async function splitPdf(file){
 await ensurePdfRuntime();
 const bytes=new Uint8Array(await readBytes(file)),source=await PDFLib.PDFDocument.load(bytes.slice()),pages=[];
 let rendered=null;
 try{const engine=await getPdfEngine();rendered=await engine.getDocument({data:bytes.slice(),isEvalSupported:false,useSystemFonts:true,useWasm:false,stopAtErrors:false}).promise}catch(e){console.warn('PDF preview unavailable',e)}
 try{
  const count=source.getPageCount();
  for(let i=0;i<count;i++){
   const doc=await PDFLib.PDFDocument.create(),[page]=await doc.copyPages(source,[i]);doc.addPage(page);
   const saved=await doc.save(),pdf=new Blob([saved],{type:'application/pdf'});
   let preview=null;
   if(rendered)try{const renderedPage=await rendered.getPage(i+1);preview=await pdfPagePreview(renderedPage);renderedPage.cleanup()}catch(e){console.warn('Page preview unavailable',e)}
   pages.push({id:uid(),kind:'pdf',title:fileTitle(file)+' · '+(i+1),text:'',pdf,preview,width:page.getWidth(),height:page.getHeight()})
  }
 }finally{if(rendered)await rendered.destroy()}
 return pages
}
function requestNewSection(){
 if(!canEdit()||categoryDialog.open)return;
 showComicEditor({kind:'chapter',isNew:true})
}
function requestComicImport(files,target){
 if(!canEdit()||!files.length||!target||categoryDialog.open)return;
 // Images added inside a specific section remain ordinary page additions;
 // a PDF or a library import must be explicitly assigned to a chapter/section.
 const classify=files.map((file,i)=>isPdf(file)||target.kind!=='panel'?i:-1).filter(i=>i>=0);
 if(!classify.length){importComicFiles(files,target,files.map(()=>target.panel),[],files.map(()=>target.projectId),[]);return}
 showSectionPicker(files,target,classify)
}
function draftChapter(choice){
 const draft={id:uid(),title:nextChapterTitle(choice.drafts.map(p=>p.title))};
 choice.drafts.push(draft);return draft
}
function importChapter(choice,id){return projectById(id)||choice.drafts.find(p=>p.id===id)||null}
function defaultImportSection(choice,index){
 const p=importChapter(choice,choice.chapters[index]),key=PANELS.includes(choice.target.panel)?choice.target.panel:'original';
 if(!p||sectionTaken(p,key)||choice.classify.some(other=>other!==index&&choice.chapters[other]===p.id&&choice.sections[other]===key))return null;
 return key
}
function showSectionPicker(files,target,classify){
 const preferred=projectById(target.projectId)||(comics.length===1?comics[0]:null);
 const choice={files:[...files],target:{...target},sections:files.map((file,i)=>classify.includes(i)?null:target.panel),chapters:files.map((file,i)=>classify.includes(i)?preferred?.id||null:target.projectId),classify:[...classify],drafts:[],rows:[]};
 if(!comics.length){const draft=draftChapter(choice);for(const i of classify)choice.chapters[i]=draft.id}
 if(classify.length===1)choice.sections[classify[0]]=defaultImportSection(choice,classify[0]);
 importChoice=choice;
 const list=q('categoryChoices');list.replaceChildren();
 for(const index of classify){
  const file=files[index],item=create('div','import-category-item'),title=create('div','import-file-title');title.textContent=file.name||fileTitle(file);item.append(title);
  const chapterLabel=create('div','import-field-label');chapterLabel.textContent='Chapter';item.append(chapterLabel);
  const chapters=create('div','panel-pills import-pills chapter-pills');chapters.setAttribute('role','radiogroup');chapters.setAttribute('aria-label','Chapter for '+fileTitle(file));item.append(chapters);
  const titleField=create('label','chapter-name-field'),input=create('input','chapter-name-input');input.type='text';input.placeholder='Chapter title';input.setAttribute('aria-label','New chapter title');input.maxLength=160;titleField.append(input);item.append(titleField);
  input.addEventListener('input',()=>{if(importChoice!==choice)return;const draft=choice.drafts.find(p=>p.id===choice.chapters[index]);if(draft){draft.title=input.value;refreshSectionPicker()}});
  const sectionLabel=create('div','import-field-label');sectionLabel.textContent='Section';item.append(sectionLabel);
  const group=create('div','panel-pills import-pills');group.setAttribute('role','radiogroup');group.setAttribute('aria-label','Section for '+fileTitle(file));
  const buttons=[];
  for(const key of PANELS){
   const button=create('button','panel-pill');button.type='button';button.textContent=PANEL_NAMES[key];button.setAttribute('role','radio');
   button.addEventListener('click',()=>{if(importChoice!==choice||button.disabled)return;choice.sections[index]=key;refreshSectionPicker()});buttons.push({key,button});group.append(button)
  }
  item.append(group);list.append(item);choice.rows.push({index,chapters,titleField,input,buttons})
 }
 const status=create('div','category-status');choice.status=status;list.append(status);refreshSectionPicker();categoryDialog.showModal()
}
function refreshSectionPicker(){
 const choice=importChoice;if(!choice)return;
 const options=[...comics,...choice.drafts];
 for(const row of choice.rows){
  const {index,chapters,titleField,input,buttons}=row;
  chapters.replaceChildren();
  for(const p of options){
   const button=create('button','panel-pill chapter-choice');button.type='button';button.textContent=p.title.trim()||'New chapter';button.setAttribute('role','radio');button.classList.toggle('selected',choice.chapters[index]===p.id);button.setAttribute('aria-checked',String(choice.chapters[index]===p.id));
   button.addEventListener('click',()=>{if(importChoice!==choice)return;if(choice.chapters[index]!==p.id){choice.chapters[index]=p.id;choice.sections[index]=defaultImportSection(choice,index);refreshSectionPicker()}});chapters.append(button)
  }
  const plus=makeButton('plus','New chapter','panel-pill chapter-add',()=>{if(importChoice!==choice)return;const draft=draftChapter(choice);choice.chapters[index]=draft.id;choice.sections[index]=defaultImportSection(choice,index);refreshSectionPicker();input.focus();input.select?.()});chapters.append(plus);
  const draft=choice.drafts.find(p=>p.id===choice.chapters[index]);titleField.hidden=!draft;if(draft&&input.value!==draft.title)input.value=draft.title;
  const p=importChapter(choice,choice.chapters[index]);
  for(const {key,button} of buttons){
   const taken=sectionTaken(p,key)||choice.classify.some(other=>other!==index&&choice.chapters[other]===p?.id&&choice.sections[other]===key);
   const on=!!p&&!taken&&choice.sections[index]===key;button.disabled=!p||taken;button.classList.toggle('selected',on);button.setAttribute('aria-checked',String(on));button.title=taken?'Section already assigned':''
  }
 }
 const valid=choice.classify.every(i=>{const p=importChapter(choice,choice.chapters[i]);return !!p&&!!p.title.trim()&&PANELS.includes(choice.sections[i])&&!sectionTaken(p,choice.sections[i])})&&
  new Set(choice.classify.map(i=>JSON.stringify([choice.chapters[i],choice.sections[i]]))).size===choice.classify.length;
 const full=choice.classify.some(i=>{const p=importChapter(choice,choice.chapters[i]);return !!p&&PANELS.every(key=>sectionTaken(p,key)||choice.classify.some(other=>other!==i&&choice.chapters[other]===p.id&&choice.sections[other]===key))});
 choice.status.textContent=full?'This chapter has no free sections. Choose another chapter or add one.':'';
 q('saveCategory').disabled=!valid
}
q('cancelCategory').addEventListener('click',()=>{importChoice=null;categoryDialog.close()});
categoryDialog.addEventListener('cancel',()=>{importChoice=null});
q('saveCategory').addEventListener('click',()=>{
 const choice=importChoice;if(!choice||q('saveCategory').disabled)return;importChoice=null;categoryDialog.close();
 importComicFiles(choice.files,choice.target,choice.sections,choice.classify,choice.chapters,choice.drafts)
});
async function importComicFiles(files,target,sections=[],classify=[],chapterIds=files.map(()=>target.projectId),drafts=[]){
 if(!canEdit()||!files.length||!target)return;
 setBusy('Importing pages…');
 queue(async()=>{
  // Revalidate each chapter/section pair within the write queue.
  const proposed=new Map(comics.map(p=>[p.id,p]));
  const newDrafts=new Map(drafts.map(d=>[d.id,d]));
  const reserved=new Set();
  for(const [i,file] of files.entries()){
   const id=chapterIds[i],key=sections[i],p=proposed.get(id)||newDrafts.get(id),pair=JSON.stringify([id,key]);
   if(!p||!PANELS.includes(key)||!p.title.trim())throw Error('Choose a chapter and section');
   if(classify.includes(i)){if(sectionTaken(p,key)||reserved.has(pair))throw Error('Section already assigned');reserved.add(pair)}
  }
  const additions=[];let errors=0,previewFailures=0;
  for(const [i,file] of files.entries()){
   try{
    let pages=[];
    if(isPdf(file))pages=await splitPdf(file);
    else if(await validImage(file))pages=[pageFromImage(await durableImage(file),fileTitle(file))];
    else throw Error('Unsupported file');
    previewFailures+=pages.filter(p=>p.kind==='pdf'&&!p.preview).length;
    if(pages.length)additions.push({file,pages,chapterId:chapterIds[i],section:sections[i],assigned:classify.includes(i)})
   }catch(error){console.warn('Unable to import file',error);errors++}
  }
  if(!additions.length){feedback(false);return}
  for(const id of new Set(additions.map(item=>item.chapterId))){
   const p=proposed.get(id)||{...newProject(newDrafts.get(id).title.trim()),id},panels=Object.fromEntries(PANELS.map(key=>[key,[...p.panels[key]]])),sectionTitles={...p.sectionTitles};
   for(const key of PANELS){
    const items=additions.filter(item=>item.chapterId===id&&item.section===key);if(!items.length)continue;
    if(!Object.prototype.hasOwnProperty.call(sectionTitles,key))sectionTitles[key]=fileTitle(items[0].file);
    const current=panels[key],index=key!=='original'&&id===target.projectId&&key===target.panel&&target.afterId?current.findIndex(c=>c.id===target.afterId):-1;
    current.splice(index<0?current.length:index+1,0,...items.flatMap(item=>item.pages))
   }
   proposed.set(id,{...p,panels,sectionTitles})
  }
  await commitComicCollection(orderedChapters([...proposed.values()]));
  if(target.kind==='library'||target.kind==='chapter'){workspaceMode='comics';activeComicId=null;comicPageId=null;setSidebar(false)}
  else if(workspaceMode==='comic'){activeComicId=additions[0].chapterId;comicPanel=additions[0].section;comicPageId=null}
  render();feedback(!errors&&!previewFailures)
 }).catch(error=>{console.warn(error);feedback(false)}).finally(clearBusy)
}
function wrapCanvasText(ctx,text,width){
 const lines=[];
 for(const paragraph of String(text||'').replace(/\r\n/g,'\n').split('\n')){
  if(!paragraph){lines.push('');continue}
  let line='';
  for(const word of paragraph.split(/\s+/)){
   const next=line?line+' '+word:word;
   if(ctx.measureText(next).width<=width){line=next;continue}
   if(line){lines.push(line);line=''}
   if(ctx.measureText(word).width<=width){line=word;continue}
   for(const ch of word){if(ctx.measureText(line+ch).width>width&&line){lines.push(line);line=''}line+=ch}
  }
  lines.push(line)
 }
 return lines
}
async function addManuscriptPdf(doc,title,text){
 const scale=2,width=612*scale,height=792*scale,margin=60*scale,lineHeight=17*scale;
 let canvas=create('canvas');canvas.width=width;canvas.height=height;let ctx=canvas.getContext('2d');
 ctx.font='26px system-ui, sans-serif';const lines=wrapCanvasText(ctx,text,width-margin*2);
 let offset=0,first=true;
 do{
  ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.fillStyle='#171717';let y=margin;
  if(first&&title){ctx.font='bold 34px system-ui,sans-serif';const headings=wrapCanvasText(ctx,title,width-margin*2);for(const line of headings.slice(0,4)){ctx.fillText(line,margin,y);y+=45}y+=15}
  ctx.font='26px system-ui,sans-serif';
  while(offset<lines.length&&y<=height-margin){ctx.fillText(lines[offset++],margin,y);y+=lineHeight}
  const blob=await canvasBlob(canvas,'image/png'),image=await doc.embedPng(await blob.arrayBuffer()),page=doc.addPage([612,792]);page.drawImage(image,{x:0,y:0,width:612,height:792});first=false
 }while(offset<lines.length);
 canvas.width=canvas.height=1
}
async function appendExportPage(doc,page){
 if(page.pdf){const source=await PDFLib.PDFDocument.load(await (await requireBlob(page.pdf)).arrayBuffer());const copied=await doc.copyPages(source,source.getPageIndices());for(const p of copied)doc.addPage(p)}
 else if(page.image||page.preview){
  const blob=await requireBlob(page.image||page.preview);let image;
  if(blob.type==='image/jpeg'||blob.type==='image/jpg')image=await doc.embedJpg(await blob.arrayBuffer());else image=await doc.embedPng(await (await pngBlob(blob)).arrayBuffer());
  const size=image.scale(Math.min(612/image.width,792/image.height));const p=doc.addPage([size.width,size.height]);p.drawImage(image,{x:0,y:0,width:size.width,height:size.height})
 }
 if(page.text||(!page.pdf&&!page.image&&!page.preview))await addManuscriptPdf(doc,page.title,page.text)
}
async function buildComicPdf(p,panels){
 await ensurePdfRuntime();
 const doc=await PDFLib.PDFDocument.create();
 for(const key of panels)for(const page of p.panels[key])await appendExportPage(doc,page);
 if(!doc.getPageCount())throw Error('No pages to export');
 return new Blob([await doc.save()],{type:'application/pdf'})
}
async function exportComic(id,panels){
 const p=projectById(id);if(!p)return;
 if(!panels.some(key=>p.panels[key].length)){feedback(false);return}
 setBusy('Building PDF…');
 try{
  await pending;
  const latest=projectById(id);if(!latest)throw Error('Comic unavailable');
  const blob=await buildComicPdf(latest,panels),url=URL.createObjectURL(blob),a=create('a');
  a.href=url;a.download=(latest.title.replace(/[\\/:*?"<>|]/g,'-')||'Comic')+(panels.length===1?' - '+PANEL_NAMES[panels[0]]:' - All panels')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);feedback(true)
 }catch(error){console.warn(error);feedback(false)}finally{clearBusy()}
}
function hasImages(e){const types=Array.from(e.dataTransfer?.types||[]);return types.includes('Files')||types.includes('application/x-character-vault-image')||!!draggedImage}
function clearDragHighlight(){
 if(dropHighlight)dropHighlight.classList.remove('drop-target');dropHighlight=null;
 document.body.classList.remove('dragging-background');q('editorImages').classList.remove('editor-dragging');drawer.classList.remove('comic-dragging')
}
function targetCard(e){return e.target instanceof Element?e.target.closest('[data-drop-target]'):null}
function comicTargetCard(e){return e.target instanceof Element?e.target.closest('[data-comic-target]'):null}
const isDrawerTarget=e=>e.target instanceof Element&&!!e.target.closest('#sidebar');
function comicDropTarget(e){
 if(isDrawerTarget(e)||workspaceMode==='comics'){const c=comicTargetCard(e)?._comicTarget;return c?.kind==='chapter'?{kind:'chapter',projectId:c.projectId}:{kind:'library'}}
 if(workspaceMode==='comic'){
  const c=comicTargetCard(e)?._comicTarget;
  return {kind:'panel',projectId:activeComicId,panel:comicPanel,afterId:c?.pageId||null}
 }
 return null
}
window.addEventListener('dragover',e=>{
 if(reorderSession){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='none';clearDragHighlight();return}
 if(!hasImages(e))return;e.preventDefault();if(!canEdit())return;
 if(imageViewer.open||confirm.open||comicEditor.open||categoryDialog.open){e.dataTransfer.dropEffect='none';clearDragHighlight();return}
 if(editor.open){clearDragHighlight();e.dataTransfer.dropEffect=draggedImage||editDraft.length||draftLoading?'none':'copy';if(e.dataTransfer.dropEffect==='copy')q('editorImages').classList.add('editor-dragging');return}
 if(isDrawerTarget(e)){clearDragHighlight();drawer.classList.add('comic-dragging');e.dataTransfer.dropEffect=draggedImage?'none':'copy';return}
 if(workspaceMode!=='vault'){
  const card=comicTargetCard(e);clearDragHighlight();if(card){dropHighlight=card;card.classList.add('drop-target')}else document.body.classList.add('dragging-background');
  e.dataTransfer.dropEffect=draggedImage?'none':'copy';return
 }
 const card=targetCard(e),groupCard=characterGroup===null&&!activePath.length?e.target?.closest?.('[data-character-group]'):null;
 if(groupCard){clearDragHighlight();dropHighlight=groupCard;groupCard.classList.add('drop-target');e.dataTransfer.dropEffect=draggedImage?'none':'copy';return}
 if(card&&draggedImage&&pathKey(card._dropTarget.path)===draggedImage.key){e.dataTransfer.dropEffect='none';clearDragHighlight();return}
 e.dataTransfer.dropEffect=draggedImage?'move':'copy';
 if(card!==dropHighlight){clearDragHighlight();dropHighlight=card;if(card)card.classList.add('drop-target')}
 document.body.classList.toggle('dragging-background',!card)
});
window.addEventListener('dragleave',e=>{if(e.relatedTarget==null&&(e.clientX<=0||e.clientY<=0||e.clientX>=innerWidth||e.clientY>=innerHeight))clearDragHighlight()});
window.addEventListener('drop',e=>{
 if(reorderSession){e.preventDefault();clearDragHighlight();return}
 if(!hasImages(e))return;e.preventDefault();if(!canEdit())return;const card=targetCard(e),source=draggedImage,comicTarget=comicDropTarget(e);draggedImage=null;clearDragHighlight();
 if(imageViewer.open||confirm.open||comicEditor.open||categoryDialog.open||reorderSession)return;
 const files=Array.from(e.dataTransfer.files||[]);
 if(editor.open){if(!source)addImages(files,{kind:'editor'});return}
 if(source){if(!comicTarget)moveVaultImage(source,card?card._dropTarget:{kind:'background',path:[...activePath]});return}
 if(comicTarget){requestComicImport(files,comicTarget);return}
 const pdfs=files.filter(isPdf),images=files.filter(file=>!isPdf(file));
 if(images.length)addImages(images,card?card._dropTarget:{kind:'background',path:[...activePath],group:e.target?.closest?.('[data-character-group]')?.dataset.characterGroup??characterGroup??'all'});
 if(pdfs.length)requestComicImport(pdfs,{kind:'library'})
});
window.addEventListener('dragend',()=>{draggedImage=null;clearDragHighlight()});
// A selected card is the keyboard clipboard unit. Normal text selection,
// inputs, textareas and modal fields keep their browser clipboard behavior.
const CARD_CLIPBOARD_TYPE='application/x-character-vault-card';
const cardSelectionKey=target=>target?JSON.stringify(target.kind==='character'?['character',...target.path]:target.kind==='chapter'?['chapter',target.projectId]:['page',target.projectId,target.panel,target.pageId]):'';
function refreshCardSelection(){
 const selected=cardSelectionKey(selectedCard),cut=cardClipboard?.cut?cardSelectionKey(cardClipboard.source):'';
 for(const card of clipboardCards){
  if(!card.isConnected){clipboardCards.delete(card);continue}
  const key=cardSelectionKey(card._clipboardTarget);card.classList.toggle('keyboard-selected',!!selected&&key===selected);card.classList.toggle('keyboard-cut',!!cut&&key===cut)
 }
}
function wireClipboardCard(card,target){
 if(!canEdit())return;card._clipboardTarget=target;card.dataset.clipboardCard='true';card.tabIndex=0;
 clipboardCards.add(card);
 const key=cardSelectionKey(target);card.classList.toggle('keyboard-selected',cardSelectionKey(selectedCard)===key);card.classList.toggle('keyboard-cut',!!cardClipboard?.cut&&cardSelectionKey(cardClipboard.source)===key);
 const select=()=>{if(!canEdit())return;selectedCard=target;refreshCardSelection()};
 card.addEventListener('pointerdown',e=>{if(e.button===0&&!e.altKey)select()},{capture:true});
 card.addEventListener('focusin',select);card.addEventListener('click',select,{capture:true})
}
function selectionInView(){
 const t=selectedCard;if(!t)return null;
 if(t.kind==='character')return workspaceMode==='vault'&&(characterGroup!==null||activePath.length)&&pathKey(t.path.slice(0,-1))===pathKey(activePath)&&getNode(t.path)&&rootMatchesGroup(getNode([t.path[0]]))?t:null;
 if(t.kind==='chapter')return (workspaceMode==='comics'||sidebarOpen)&&projectById(t.projectId)?t:null;
 if(t.kind==='page')return workspaceMode==='comic'&&activeComicId===t.projectId&&comicPanel===t.panel&&comicEditMode&&!comicPageId&&projectById(t.projectId)?.panels[t.panel]?.some(p=>p.id===t.pageId)?t:null;
 return null
}
function editableTarget(target){return !!target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])')||!!target?.isContentEditable}
function modalOpen(){return imageViewer.open||editor.open||comicEditor.open||categoryDialog.open||confirm.open||accessDialog.open}
function currentCard(target){
 if(target.kind==='character')return getNode(target.path);
 const p=projectById(target.projectId);return target.kind==='chapter'?p:p?.panels[target.panel]?.find(x=>x.id===target.pageId)
}
function clipboardText(item,target){
 if(target.kind==='character')return textValue(item)||item.imageLabels?.[0]||'Character Vault card';
 return item.text||item.title||'Character Vault card'
}
function writeCardClipboard(e,cut){
 if(!canEdit()||modalOpen()||editableTarget(e.target)||window.getSelection?.()?.toString())return;
 const source=selectionInView();if(!source)return;const record=currentCard(source);if(!record||!e.clipboardData)return;
 const plain=clipboardText(record,source),token=uid();
 try{
  e.clipboardData.setData('text/plain',plain);
  try{e.clipboardData.setData(CARD_CLIPBOARD_TYPE,token)}catch{}
 }catch{return}
 e.preventDefault();cardClipboard={source,record,plain,token,cut};refreshCardSelection();feedback(true)
}
function cloneCharacterCard(node){
 return {...node,id:uid(),images:[...node.images],imageLabels:[...node.imageLabels],children:node.children.map(cloneCharacterCard)}
}
function characterCardForParent(card,parent){
 if(parent.length){const {galleryOrder,vaultSchema,createdAt,...child}=card;return child}
 return {...normalizeNode(card),vaultSchema:3,createdAt:Date.now()}
}
function cloneChapter(chapter){
 return {...chapter,id:uid(),createdAt:Date.now(),beforeAllCharacters:false,title:chapter.title+' copy',panelOrder:[...chapter.panelOrder],sectionTitles:{...chapter.sectionTitles},notes:{...chapter.notes},panels:Object.fromEntries(PANELS.map(key=>[key,chapter.panels[key].map(page=>({...page,id:uid()}))]))}
}
function insertAfter(items,item,afterId){
 const index=afterId?items.findIndex(x=>x.id===afterId):-1;
 return index<0?[...items,item]:[...items.slice(0,index+1),item,...items.slice(index+1)]
}
function pasteVaultCard(clip,parent,afterId,group=characterGroup){
 const original=clip.cut?getNode(clip.source.path):clip.record;if(!original)throw Error('Card unavailable');
 if(clip.cut&&parent.length>=clip.source.path.length&&clip.source.path.every((id,i)=>id===parent[i]))throw Error('Cannot move a card inside itself');
 let next=characters;
 if(clip.cut)next=treeRemove(next,clip.source.path);
 let card=characterCardForParent(clip.cut?original:cloneCharacterCard(original),parent);
 if(!parent.length)card=rootChapterMembership(card,group,clip.source.path.length>1?chapterIdsOf(getNode([clip.source.path[0]])):[]);
 if(parent.length)next=treeChange(next,parent,p=>({...p,children:insertAfter(p.children,card,afterId)}));
 else next=insertAfter(next,card,afterId);
 return {next:orderedRoots(next),selection:{kind:'character',path:[...parent,card.id]}}
}
function pasteComicChapter(clip,afterId){
 const original=clip.cut?projectById(clip.source.projectId):clip.record;if(!original)throw Error('Chapter unavailable');
 const chapter=clip.cut?original:cloneChapter(original),list=clip.cut?comics.filter(p=>p.id!==original.id):comics;
 return {next:orderedChapters(insertAfter(list,chapter,afterId)),selection:{kind:'chapter',projectId:chapter.id}}
}
function pasteComicPage(clip,target,afterId){
 const original=clip.cut?currentCard(clip.source):clip.record,p=projectById(target.projectId);if(!original||!p)throw Error('Page unavailable');
 // Original pages can be appended to or moved out, but their order is locked.
 if(clip.cut&&clip.source.projectId===target.projectId&&clip.source.panel==='original'&&target.panel==='original')return null;
 const page=clip.cut?original:{...original,id:uid()};let next=comics;
 if(clip.cut)next=next.map(c=>c.id===clip.source.projectId?{...c,panels:{...c.panels,[clip.source.panel]:c.panels[clip.source.panel].filter(p=>p.id!==original.id)}}:c);
 next=next.map(c=>c.id===target.projectId?{...c,sectionTitles:{...c.sectionTitles,[target.panel]:sectionTaken(c,target.panel)?sectionTitle(c,target.panel):PANEL_NAMES[target.panel]},panels:{...c.panels,[target.panel]:insertAfter(c.panels[target.panel],page,target.panel==='original'?null:afterId)}}:c);
 return {next,selection:{kind:'page',projectId:target.projectId,panel:target.panel,pageId:page.id}}
}
function pasteStoredCard(clip){
 const selected=selectionInView(),mode=sidebarOpen&&clip.source.kind==='chapter'?'comics':workspaceMode,parent=[...activePath],group=characterGroup??'all',projectId=activeComicId,panel=comicPanel;
 return queue(async()=>{
  if(clip.cut&&cardClipboard!==clip)return;
  let result;
  if(clip.source.kind==='character'&&mode==='vault'){
   if(clip.cut&&pathKey(clip.source.path.slice(0,-1))===pathKey(parent)&&selected&&cardSelectionKey(selected)===cardSelectionKey(clip.source))return;
   result=pasteVaultCard(clip,parent,selected?.kind==='character'?selected.path.at(-1):null,group);await persistVaultTree(result.next);if(characterGroup===null&&!parent.length)characterGroup=group;
  }else if(clip.source.kind==='chapter'&&mode==='comics'){
   if(clip.cut&&selected&&cardSelectionKey(selected)===cardSelectionKey(clip.source))return;
   result=pasteComicChapter(clip,selected?.kind==='chapter'?selected.projectId:null);await commitComicCollection(result.next)
  }else if(clip.source.kind==='page'&&mode==='comic'){
   if(clip.cut&&selected&&cardSelectionKey(selected)===cardSelectionKey(clip.source))return;
   result=pasteComicPage(clip,{projectId,panel},selected?.kind==='page'?selected.pageId:null);if(!result)return;await commitComicCollection(result.next)
  }else{feedback(false);return}
  if(clip.cut&&cardClipboard===clip)cardClipboard=null;
  selectedCard=result.selection;render();feedback(true)
 }).catch(()=>feedback(false))
}
function pasteExternal(e){
 const data=e.clipboardData;if(!data)return;const files=Array.from(data.files||[]);const plain=data.getData('text/plain');
 if(files.length){
  const eligible=files.filter(f=>isPdf(f)||f.type.startsWith('image/'));if(!eligible.length)return;
  e.preventDefault();
  if(editor.open){addEditorImages(eligible.filter(f=>!isPdf(f)),[]);return}
  if(workspaceMode==='vault'&&!sidebarOpen){
   const selected=selectionInView(),images=eligible.filter(f=>!isPdf(f)),pdfs=eligible.filter(isPdf);
   if(images.length)addImages(images,selected?.kind==='character'?{kind:'card',path:selected.path}:{kind:'background',path:[...activePath]});
   if(pdfs.length)requestComicImport(pdfs,{kind:'library'})
  }else requestComicImport(eligible,workspaceMode==='comic'&&!sidebarOpen?{kind:'panel',projectId:activeComicId,panel:comicPanel}:{kind:'library'});
  return
 }
 if(!plain.trim()||modalOpen())return;
 if(workspaceMode==='vault'){
  const parent=[...activePath],group=characterGroup??'all';e.preventDefault();queue(async()=>{await appendCards(parent,[parent.length?newCard([],[],'',plain):rootCard([],[],'',plain,group)]);if(characterGroup===null&&!parent.length)characterGroup=group;render();feedback(true)}).catch(()=>feedback(false))
 }else if(workspaceMode==='comic'){
  const id=activeComicId,key=comicPanel;e.preventDefault();queue(async()=>{await updateComic(id,p=>({...p,sectionTitles:{...p.sectionTitles,[key]:sectionTaken(p,key)?sectionTitle(p,key):PANEL_NAMES[key]},panels:{...p.panels,[key]:[...p.panels[key],pageFromText('',plain)]}}));render();feedback(true)}).catch(()=>feedback(false))
 }
}
window.addEventListener('copy',e=>writeCardClipboard(e,false));
window.addEventListener('cut',e=>writeCardClipboard(e,true));
window.addEventListener('paste',e=>{
 if(!canEdit()||editableTarget(e.target)||!e.clipboardData)return;
 if(modalOpen()){if(editor.open)pasteExternal(e);return}
 const token=e.clipboardData.getData(CARD_CLIPBOARD_TYPE),plain=e.clipboardData.getData('text/plain');
 if(cardClipboard&&(!e.clipboardData.files?.length)&&(token===cardClipboard.token||(!token&&plain===cardClipboard.plain))){
  e.preventDefault();pasteStoredCard(cardClipboard);return
 }
 pasteExternal(e)
});
window.addEventListener('pointerdown',e=>{
 if(!canEdit()||modalOpen()||!selectedCard||e.target?.closest?.('[data-clipboard-card],.toolbar,.sidebar-top'))return;
 selectedCard=null;refreshCardSelection()
},{capture:true});
window.addEventListener('keydown',e=>{
 if(imageViewer.open&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  e.preventDefault();stepViewerImage(e.key==='ArrowLeft'?-1:1);return
 }
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key?.toLowerCase()==='z'&&canEdit()&&!modalOpen()&&!editableTarget(e.target)){
  e.preventDefault();historyStep(e.shiftKey?'redo':'undo');return
 }
 if(e.key!=='Escape')return;
 if(cardClipboard?.cut&&!modalOpen()){cardClipboard=null;refreshCardSelection();e.preventDefault();return}
 if(reorderSession){e.preventDefault();abortReorder();return}
 if(imageViewer.open){e.preventDefault();imageViewer.close();return}
 if(editor.open||comicEditor.open||categoryDialog.open||confirm.open)return;
 if(sidebarOpen){setSidebar(false);return}
 if(workspaceMode==='vault'&&(activePath.length||characterGroup!==null))closeSheet();
 else if(workspaceMode==='comic'){if(comicPageId){comicPageId=null;render()}else goComicLibrary()}
});
for(const [id,name] of Object.entries({titleIcon:'title',bodyIcon:'body',cancelEditor:'x',saveEditor:'check',comicTitleIcon:'title',comicTextIcon:'body',cancelComicEditor:'x',saveComicEditor:'check',confirmSymbol:'trash',cancelDelete:'x',confirmDelete:'check'}))q(id).innerHTML=icon(name);
// One shared editor-only notebook per comic. Drafts stay in memory until the
// cloud write completes, regardless of which panel is currently open.
const noteDrafts=new Map(),noteTimers=new Map();
let readerCleanup=null,minimapRefresh=null,readerPositions={},viewTimer=0,mobileNotesOpen=false;
const noteKey=(id,panel)=>JSON.stringify([id,panel]);
const sharedNoteKey=id=>JSON.stringify([id,'shared']);
function noteUpdate(projectId,value){
 if(!canEdit())return;
 const key=sharedNoteKey(projectId),entry={projectId,value,updatedAt:Date.now()};noteDrafts.set(key,entry);
 clearTimeout(noteTimers.get(key));noteTimers.set(key,setTimeout(()=>saveNoteEntry(key),180));setCloudStatus('saving')
}
function saveNoteEntry(key){
 clearTimeout(noteTimers.get(key));noteTimers.delete(key);const entry=noteDrafts.get(key);if(!entry)return Promise.resolve();
 return queue(async()=>{
  if(!projectById(entry.projectId)||noteDrafts.get(key)!==entry)return;
  await updateComic(entry.projectId,p=>({...p,notes:{shared:entry.value}}));
  // updateComic retains the new note in memory even when the cloud write fails; automatic retries include it.
  if(noteDrafts.get(key)===entry)noteDrafts.delete(key)
 }).catch(error=>{console.warn(error);setCloudStatus('unsaved','Not saved')})
}
async function flushAllNotes(){await Promise.all([...noteDrafts.keys()].map(saveNoteEntry))}
function makeNotesPanel(p){
 if(!canEdit())return null;
 const aside=create('aside','notes-panel editor-only');aside.setAttribute('aria-label','Comic notes');
 const heading=create('div','notes-heading'),headingLabel=create('span','notes-desktop-label');headingLabel.textContent='Notes';heading.append(headingLabel);
 const toggle=makeButton('chevron','Toggle notes','mobile-notes-toggle',()=>{
  mobileNotesOpen=!mobileNotesOpen;aside.classList.toggle('mobile-notes-open',mobileNotesOpen);toggle.setAttribute('aria-expanded',String(mobileNotesOpen));minimapRefresh?.()
 });
 const toggleText=create('span');toggleText.textContent='Notes';toggle.append(toggleText);toggle.setAttribute('aria-expanded',String(mobileNotesOpen));
 aside.classList.toggle('mobile-notes-open',mobileNotesOpen);heading.append(toggle);
 const copy=makeButton('copy','Copy notes','circle small',()=>copyText(field.value));heading.append(copy);
 const field=create('textarea','notes-field');field.placeholder='Notes…';field.setAttribute('aria-label','Comic notes');
 field.value=noteDrafts.get(sharedNoteKey(p.id))?.value??p.notes?.shared??'';
 field.addEventListener('input',()=>noteUpdate(p.id,field.value));
 field.addEventListener('blur',()=>{const key=sharedNoteKey(p.id);if(noteDrafts.has(key))saveNoteEntry(key)});
 aside.append(heading,field);return aside
}
function getViewState(){
 return {workspaceMode,activePath:[...activePath],characterGroup,activeComicId,comicPanel,comicEditMode,comicPageId,readerPositions:{...readerPositions}}
}
function applyViewState(state){
 if(!state||typeof state!=='object')return;
 if(Array.isArray(state.activePath))activePath=state.activePath.filter(x=>typeof x==='string');
 if(state.characterGroup===null||typeof state.characterGroup==='string')characterGroup=state.characterGroup;else if(activePath.length)characterGroup='all';
 if(state.workspaceMode==='comic'&&projectById(state.activeComicId)){
  workspaceMode='comic';activeComicId=state.activeComicId;comicPanel=PANELS.includes(state.comicPanel)?state.comicPanel:'original';comicEditMode=!!state.comicEditMode;
  comicPageId=state.comicPageId||null
 }else if(state.workspaceMode==='comics'){workspaceMode='comics';activeComicId=null}
 else{workspaceMode='vault'}
 readerPositions=state.readerPositions&&typeof state.readerPositions==='object'?state.readerPositions:{};
 for(const p of comics)for(const id of p.legacyComicIds||[])if(id!==p.id)for(const key of PANELS)for(const mode of [':edit',':read']){
  const current=noteKey(p.id,key)+mode,prior=noteKey(id,key)+mode;
  if(!Number.isFinite(readerPositions[current])&&Number.isFinite(readerPositions[prior]))readerPositions[current]=readerPositions[prior]
 }
}
function saveViewState(){clearTimeout(viewTimer)}
function scheduleViewSave(){clearTimeout(viewTimer);viewTimer=setTimeout(saveViewState,150)}
function miniPreview(page){
 const visual=create('div','minimap-page');
 if(page.preview||page.image){const image=create('img');durableImageSource(image,page.preview||page.image,{passive:true});image.alt='';image.draggable=false;visual.append(image)}
 else if(page.text){const text=create('div','mini-text');text.textContent=(page.title? page.title+'\n':'')+page.text;visual.append(text)}
 else{const blank=create('div','mini-blank');blank.innerHTML=icon('file');visual.append(blank)}
 return visual
}
function mountMinimap(workspace,scroll,content,pages,p,panel,focusId,edit=false){
 const rail=create('aside','minimap-rail');rail.setAttribute('aria-label','Document minimap');
 const head=create('div','minimap-heading');head.textContent=pages.length?String(pages.length)+' '+(pages.length===1?'page':'pages'):'';
 const track=create('div','minimap-track');track.setAttribute('role','slider');track.setAttribute('aria-label','Scroll position');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.tabIndex=0;
 const thumbnails=pages.map(page=>{const node=miniPreview(page);node.dataset.miniPage=page.id;track.append(node);return node});
 const indicator=create('div','minimap-viewport');track.append(indicator);rail.append(head,track);workspace.append(rail);
 const viewKey=noteKey(p.id,panel)+(edit?':edit':':read');
 let raf=0,initial=true,pointer=null,observer=null,disposed=false;
 function fit(){
  if(disposed||!workspace.isConnected)return;
  const rect=workspace.getBoundingClientRect(),mobile=window.matchMedia?.('(max-width: 900px)').matches;
  const viewport=mobile?window.visualViewport?.height||window.innerHeight:window.innerHeight;
  const available=Math.max(mobile?260:300,viewport-rect.top-18);
  workspace.style.height=available+'px';
  refresh()
 }
 function pageElements(){return Array.from(content.children).filter(el=>el.dataset.readerPage||el.dataset.cardKey)}
 function refresh(){
  if(disposed||!workspace.isConnected)return;
  const total=Math.max(scroll.scrollHeight,scroll.clientHeight,1),height=track.clientHeight||1;
  const scrollRect=scroll.getBoundingClientRect(),elements=pageElements();
  for(let i=0;i<thumbnails.length;i++){
   const mini=thumbnails[i],el=elements.find(node=>(node.dataset.readerPage||node.dataset.cardKey)===mini.dataset.miniPage);if(!el){mini.style.display='none';continue}
   mini.style.display='';
   const rect=el.getBoundingClientRect(),top=rect.top-scrollRect.top+scroll.scrollTop;
   mini.style.top=Math.max(0,top/total*100)+'%';mini.style.height=Math.max(.55,rect.height/total*100)+'%'
  }
  const fraction=Math.min(1,scroll.clientHeight/total),top=scroll.scrollTop/total;
  indicator.style.top=(top*100)+'%';indicator.style.height=(fraction*100)+'%';
  track.setAttribute('aria-valuenow',String(Math.round(scroll.scrollTop/Math.max(1,total-scroll.clientHeight)*100)));
  track.setAttribute('aria-valuetext',Math.round(top*100)+' percent through document');
  if(initial){
   initial=false;const focus=focusId&&elements.find(el=>(el.dataset.readerPage||el.dataset.cardKey)===focusId);
   if(focus){const rect=focus.getBoundingClientRect();scroll.scrollTop=rect.top-scrollRect.top+scroll.scrollTop}
   else if(Number.isFinite(readerPositions[viewKey]))scroll.scrollTop=readerPositions[viewKey]
  }
 }
 function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;refresh()})}
 function onScroll(){readerPositions[viewKey]=scroll.scrollTop;scheduleViewSave();schedule()}
 function jump(clientY){
  const rect=track.getBoundingClientRect(),ratio=Math.max(0,Math.min(1,(clientY-rect.top)/Math.max(1,rect.height)));
  scroll.scrollTop=Math.max(0,Math.min(scroll.scrollHeight-scroll.clientHeight,ratio*scroll.scrollHeight-scroll.clientHeight/2));schedule()
 }
 track.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;e.preventDefault();pointer=e.pointerId;try{track.setPointerCapture(pointer)}catch{}jump(e.clientY)});
 track.addEventListener('pointermove',e=>{if(pointer===e.pointerId){e.preventDefault();jump(e.clientY)}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(event,e=>{if(pointer===e.pointerId)pointer=null});
 track.addEventListener('keydown',e=>{const delta=e.key==='ArrowDown'?80:e.key==='ArrowUp'?-80:e.key==='PageDown'?scroll.clientHeight:e.key==='PageUp'?-scroll.clientHeight:0;if(delta){e.preventDefault();scroll.scrollTop+=delta}else if(e.key==='Home'||e.key==='End'){e.preventDefault();scroll.scrollTop=e.key==='Home'?0:scroll.scrollHeight}});
 scroll.addEventListener('scroll',onScroll,{passive:true});
 window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(schedule);observer.observe(scroll);observer.observe(content)}
 content.addEventListener('load',schedule,true);
 minimapRefresh=schedule;readerCleanup=()=>{disposed=true;if(minimapRefresh===schedule)minimapRefresh=null;observer?.disconnect();if(raf)cancelAnimationFrame(raf);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);scroll.removeEventListener('scroll',onScroll);content.removeEventListener('load',schedule,true)};
 requestAnimationFrame(fit)
}
function renderReadingWorkspace(p,pages,focusId=null){
 const workspace=create('div','reading-workspace'+(canEdit()?'':' no-notes'));
 if(canEdit())workspace.append(makeNotesPanel(p));
 const scroll=create('section','reader-scroll'),content=create('div','reader-column');
 scroll.setAttribute('aria-label','Document reader');scroll.tabIndex=0;
 if(pages.length){for(const page of pages)content.append(renderPageBody(page,!!focusId))}
 else{const empty=create('div','reader-empty');empty.append(makeButton('upload','Add PDF or images','circle large',()=>pickComic({kind:'panel',projectId:p.id,panel:comicPanel})));content.append(empty)}
 scroll.append(content);workspace.append(scroll);app.append(workspace);
 mountMinimap(workspace,scroll,content,pages,p,comicPanel,focusId)
}
function renderEditingWorkspace(p,grid,pages){
 const workspace=create('div','reading-workspace edit-reading'+(canEdit()?'':' no-notes'));
 if(canEdit())workspace.append(makeNotesPanel(p));
 const scroll=create('section','reader-scroll');scroll.append(grid);workspace.append(scroll);app.append(workspace);
 mountMinimap(workspace,scroll,grid,pages,p,comicPanel,null,true)
}
window.addEventListener('pagehide',()=>{saveViewState();if(canEdit())flushAllNotes()});
document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='hidden'){saveViewState();if(canEdit())flushAllNotes()}});
ready=Promise.resolve();applyAccess();void restoreStoredAccess();
