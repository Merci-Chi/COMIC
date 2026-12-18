
'use strict';
const icons={
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.8-1.2"/>',
 // Panel-left: Lucide (ISC), https://lucide.dev/icons/panel-left
 panelLeft:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
 book:'<path d="M4 19.5V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14"/>',
 cards:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6"/>',
 download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
 grip:'<circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 back:'<path d="m14.5 5-7 7 7 7"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 edit:'<path d="m5 19 4-1 10-10-4-4L5 14l-1 5zM13 6l4 4"/>',
 title:'<path d="M4 5h16M12 5v14M8 19h8"/>',
 body:'<path d="M4 5h16M4 10h16M4 15h16M4 20h10"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-5 5 6"/>',
 imagePlus:'<path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M3 17l5-5 4 4 4-5 5 6M18 2v8m-4-4h8"/><circle cx="8" cy="8" r="1"/>',
 alert:'<path d="M12 7v7M12 18h.01"/><circle cx="12" cy="12" r="10"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
const q=id=>document.getElementById(id);
const app=q('app'),input=q('photoInput'),editor=q('editorDialog'),confirm=q('confirmDialog');
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const create=(tag,cls)=>{const node=document.createElement(tag);if(cls)node.className=cls;return node};
function makeButton(name,label,cls='circle',action){const el=create('button',cls);el.type='button';el.className=cls;el.setAttribute('aria-label',label);el.innerHTML=icon(name);const editorOnly=['trash','grip','imagePlus','edit','plus','upload','copy','check','file'].includes(name);if(editorOnly)el.classList.add('editor-only');if(action)el.addEventListener('click',event=>{if(!editorOnly||canEdit())action(event)});return el}
let characters=[],activePath=[],database=null,urls=[],urlByBlob=new WeakMap(),editTarget=null,editDraft=[],draftVersion=0,draftLoading=0,deletion=null,pickerTarget=null,feedbackTimer=0,draggedImage=null,dropHighlight=null;
let pending=Promise.resolve(),ready,reorderSession=null;
const shiftAnimations=new WeakMap(),visible=new Map();
const imageList=arr=>Array.isArray(arr)?arr.filter(x=>x instanceof Blob):[];
const labelsFor=(images,labels)=>images.map((_,i)=>typeof labels?.[i]==='string'?labels[i]:'');
const newCard=(images=[],labels=[],title='',text='')=>({id:uid(),title,text,images:[...images],imageLabels:labelsFor(images,labels),children:[]});
const textValue=card=>card?.text?.trim()?card.text:card?.title||'';
const hasText=card=>!!(card?.title?.trim()||card?.text?.trim());
const pathKey=path=>JSON.stringify(path);
function normalizeNode(c){
 const images=imageList(c.images);
 return {...c,title:String(c.title||''),text:String(c.text||''),images,imageLabels:labelsFor(images,c.imageLabels),children:Array.isArray(c.children)?c.children.map(normalizeNode):[]}
}
function orderByKeys(items,keys,keyOf){
 const remaining=new Map(items.map(item=>[keyOf(item),item])),result=[];
 for(const key of Array.isArray(keys)?keys:[]){if(remaining.has(key)){result.push(remaining.get(key));remaining.delete(key)}}
 return result.concat([...remaining.values()])
}
function normalize(c){
 if(c.vaultSchema===3)return normalizeNode(c);
 // Migrate the old gallery/portrait/block/reference model to the same recursive
 // card structure at every level. Retain the previous mixed sheet order.
 const legacyImage=c.image instanceof Blob&&!Array.isArray(c.images)?[c.image]:[];
 const inside=Array.isArray(c.images)?imageList(c.images):legacyImage;
 const covers=Array.isArray(c.coverImages)?imageList(c.coverImages).slice(0,2):legacyImage;
 const items=[];
 if(inside.length)items.push({key:'portrait:'+c.id+':',card:{...newCard(inside,c.imageLabels),id:'portrait-'+c.id,role:'portrait-copy'}});
 for(const b of c.blocks||[])items.push({key:'block:'+c.id+':'+b.id,card:normalizeNode({...b,children:[]})});
 for(const r of c.references||[])items.push({key:'reference:'+c.id+':'+r.id,card:normalizeNode({...r,children:[]})});
 return {vaultSchema:3,id:c.id,createdAt:c.createdAt||0,galleryOrder:c.galleryOrder,title:String(c.coverBlock?.title||''),text:String(c.coverBlock?.text||''),images:covers,imageLabels:labelsFor(covers,c.coverImageLabels),children:orderByKeys(items,c.sheetOrder,item=>item.key).map(item=>item.card)}
}
function gallerySort(a,b){
 const aa=Number.isFinite(a.galleryOrder)?a.galleryOrder:Infinity,bb=Number.isFinite(b.galleryOrder)?b.galleryOrder:Infinity;
 return aa!==bb?aa-bb:(a.createdAt||0)-(b.createdAt||0)
}
function addOverflowImages(root,images,labels){
 if(!images.length)return root;
 const old=root.children.find(c=>c.role==='overflow');
 if(old)return {...root,children:root.children.map(c=>c.id===old.id?{...c,images:[...c.images,...images],imageLabels:[...c.imageLabels,...labelsFor(images,labels)]}:c)};
 return {...root,children:[{...newCard(images,labels),role:'overflow'},...root.children]}
}
function rootCard(images=[],labels=[],title='',text=''){
 const base={...newCard(images.slice(0,2),labels.slice(0,2),title,text),vaultSchema:3,createdAt:Date.now()};
 return addOverflowImages(base,images.slice(2),labels.slice(2))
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
function durableImageSource(img,blob){
 if(brokenBlobs.has(blob)){showMissingImage(img);return}
 img.src=objectUrl(blob);
 img.addEventListener('error',()=>{
  // Try an immediate byte-backed data URL once before reporting the failure.
  if(img.dataset.recoveryTried==='true'){showMissingImage(img);return}
  img.dataset.recoveryTried='true';
  encodeBlob(blob).then(record=>{if(record.missing){showMissingImage(img);legacyMissing++;return}img.src='data:'+record.type+';base64,'+record.data}).catch(()=>showMissingImage(img))
 })
}
function showMissingImage(img){
 img.classList.add('unavailable-image');img.alt='';
 img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200"><rect width="160" height="200" fill="#282828"/><g fill="none" stroke="#777" stroke-width="2"><rect x="60" y="79" width="40" height="34" rx="4"/><path d="M60 105l11-11 8 8 8-10 13 13M54 74l52 45"/></g></svg>')
}
function hasBroken(value){if(value instanceof Blob)return brokenBlobs.has(value);if(Array.isArray(value))return value.some(hasBroken);if(value&&typeof value==='object')return Object.values(value).some(hasBroken);return false}
// Shared vault: no local document writes, no account sign-in. Password roles are verified server-side.
const CLOUD_URL="https://wfxuxrvygyzonkflpwoq.supabase.co/functions/v1/comic-vault";
const CLOUD_KEY="sb_publishable_e2h4t8AvCobzftt36UrDbw_NJGq8qlJ";
const CLOUD_TAG='cv-cloud-asset-v1',CHUNK_SIZE=4*1024*1024;
const ACCESS_KEY='comic-vault-access-v1';
let accessGeneration=0,accessBusy=false;
const revocations=new Set();
let cloudRole=null,cloudToken=null,cloudRevision=0,cloudLoaded=false,cloudDirty=false,cloudConflict=false,cloudRetryTimer=0,cloudRetryDelay=1500;
let cloudAssets=new WeakMap(),cloudPlans=new WeakMap(),cloudLoads=new Map(),persistedPaths=new Set(),deletedPaths=new Set();
let cloudSlots=0,cloudWaiters=[];
const accessDialog=q('accessDialog'),accessForm=q('accessForm'),accessMessage=q('accessMessage');
function storageLabel(state){return state==='saved'?'Saved to cloud':state==='saving'?'Saving…':state==='loading'?'Loading…':'Not saved'}
function canEdit(){return cloudRole==='editor'&&cloudLoaded}
function setCloudStatus(state,message=''){updateStorageStatus(state,message)}
function readAccessToken(){try{return localStorage.getItem(ACCESS_KEY)}catch{return null}}
function rememberAccess(token){try{localStorage.setItem(ACCESS_KEY,token)}catch{}}
function forgetAccess(token){try{if(!token||readAccessToken()===token)localStorage.removeItem(ACCESS_KEY)}catch{}}
function passwordMessage(error){return error.status===401||error.status===400?'Incorrect password.':error.status===403?'Editor password required.':error.status===429?'Too many attempts. Try again later.':'Unable to connect. Try again.'}
async function cloudApi(action,{method='GET',body,path,binary=false,token=cloudToken}={}){
 const url=new URL(CLOUD_URL);url.searchParams.set('action',action);if(path)url.searchParams.set('path',path);
 const headers={apikey:CLOUD_KEY};if(token)headers['x-comic-access']=token;
 if(body!==undefined)headers['Content-Type']=body instanceof Blob?'application/octet-stream':'application/json';
 const response=await fetch(url,{method,headers,body:body===undefined?undefined:body instanceof Blob?body:JSON.stringify(body),cache:'no-store',credentials:'omit',keepalive:action==='lock'});
 if(!response.ok){let message='Cloud request failed ('+response.status+').';try{message=(await response.json()).error||message}catch{}const err=Error(message);err.status=response.status;throw err}
 return binary?response.blob():response.json()
}
function applyAccess(){document.body.classList.toggle('vault-locked',!cloudLoaded);document.body.classList.toggle('vault-viewer',cloudRole!=='editor');q('lockedHome').hidden=cloudLoaded}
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
 const promise=(async()=>{
  // Every chunk is fetched using the signed-in user's access token.
  let chunks;
  try{chunks=await Promise.all(record.paths.map(path=>cloudSlot(()=>cloudApi('file',{path,binary:true,token}))))}
  catch(error){if(error.status!==404)throw error;const b=new Blob([],{type:record.type});brokenBlobs.add(b);cloudAssets.set(b,record);legacyMissing++;return b}
  const blob=new Blob(chunks,{type:record.type||'application/octet-stream'});
  if(blob.size!==record.size)throw Error('Incomplete stored file');
  cloudAssets.set(blob,record);return blob
 })();
 cloudLoads.set(key,promise);try{return await promise}catch(error){cloudLoads.delete(key);throw error}
}
async function decodeCloud(value,token=cloudToken){
 if(value&&value.__cvCloud===CLOUD_TAG)return loadCloudBlob(value,token);
 if(Array.isArray(value))return Promise.all(value.map(v=>decodeCloud(v,token)));
 if(value&&typeof value==='object')return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k,v])=>[k,await decodeCloud(v,token)])));
 return value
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
  const snapshot={characters:await encodeCloud(nextCharacters),comics:await encodeCloud(nextComics)};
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
  const previous=persistedPaths;persistedPaths=collectCloudPaths(snapshot);cloudDirty=false;cloudRetryDelay=1500;setCloudStatus('saved');
  // Only remove obsolete files after their references have been committed.
  await cleanupCloudAssets(previous,persistedPaths);return true
 }catch(error){if(generation!==accessGeneration)return false;console.warn('Cloud save:',error);setCloudStatus('unsaved','Not saved');if(error.status===401||error.status===403){openAccessDialog('Editor password required.')}else scheduleCloudRetry();return false}
}
async function persist(records,remove=false,storeName='characters'){
 const current=storeName==='characters'?characters:comics,map=new Map(current.map(c=>[c.id,c]));
 for(const record of records){if(remove)map.delete(record.id);else map.set(record.id,record)}
 const proposed=[...map.values()];
 await saveCloudState(storeName==='characters'?proposed:characters,storeName==='comics'?proposed:comics)
}
async function persistVaultTree(next){await saveCloudState(next,comics);characters=next}
async function commitComicCollection(next){await saveCloudState(characters,next);comics=next}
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
 clearTimeout(cloudRetryTimer);clearTimeout(viewTimer);cloudLoaded=false;cloudDirty=false;cloudConflict=false;
 for(const timer of noteTimers.values())clearTimeout(timer);noteTimers.clear();noteDrafts.clear();
 if(readerCleanup)readerCleanup();readerCleanup=null;releaseUrls();characters=[];comics=[];activePath=[];activeComicId=null;workspaceMode='vault';comicPageId=null;comicEditMode=false;comicPanel='original';readerPositions={};
 cloudAssets=new WeakMap();cloudPlans=new WeakMap();cloudLoads=new Map();persistedPaths=new Set();deletedPaths=new Set();legacyMissing=0;
}
async function loadCloud({allowMigration=true}={}){
 const token=cloudToken,generation=accessGeneration;
 const row=await cloudApi('state',{token}),raw=row.snapshot,restored=await decodeCloud(raw,token);
 if(token!==cloudToken||generation!==accessGeneration)throw Error('Session changed');
 characters=(restored.characters||[]).map(normalize).sort(gallerySort);comics=(restored.comics||[]).map(normalizeProject).sort(gallerySort);
 cloudRevision=row.revision;persistedPaths=collectCloudPaths(raw);cloudLoaded=true;
 if(canEdit()&&allowMigration&&!characters.length&&!comics.length&&cloudRevision===0){
  const previous=await readOldBrowserVault();
  if((previous?.characters?.length||previous?.comics?.length)&&window.confirm('Move the existing vault from this browser into Supabase? The old copy will be left intact.')){
   characters=(await decodeValue(previous.characters)).map(normalize).sort(gallerySort);comics=(await decodeValue(previous.comics)).map(normalizeProject).sort(gallerySort);
   const journal=legacyJson(NOTE_KEY,{});for(const entry of Object.values(journal)){const p=comics.find(c=>c.id===entry?.projectId);if(p&&PANELS.includes(entry.panel)&&typeof entry.value==='string')p.notes[entry.panel]=entry.value}
   await connectOldComics();if(cloudRevision===0)await saveCloudState(characters,comics)
  }
 }
 if(canEdit())await connectOldComics();
 if(token!==cloudToken||generation!==accessGeneration)throw Error('Session changed');
 if(!cloudDirty)setCloudStatus('saved');applyAccess();render()
}
async function revokeSession(token){
 if(!token)return;revocations.add(token);try{await cloudApi('lock',{method:'POST',token});revocations.delete(token)}catch(error){if(error.status===401)revocations.delete(token);else console.warn('Session revocation failed',error)}
}
function hideVault(){
 accessGeneration++;clearCloudMemory();cloudToken=null;cloudRole=null;accessBusy=false;
 for(const dialog of [editor,confirm,q('comicEditorDialog'),q('categoryDialog'),accessDialog])if(dialog?.open)dialog.close();
 editTarget=null;editDraft=[];deletion=null;pickerTarget=null;draggedImage=null;visible.clear();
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
 const generation=++accessGeneration;accessBusy=true;cloudToken=token;
 try{
  const auth=await cloudApi('session',{token});if(generation!==accessGeneration)return;
  if(!['editor','viewer'].includes(auth.role))throw Error('Invalid access response');
  cloudRole=auth.role;await loadCloud({allowMigration:false});if(generation===accessGeneration&&accessDialog.open)accessDialog.close()
 }catch(error){if(generation===accessGeneration){if(error.status===401||error.status===403)forgetAccess(token);hideVault()}}
 finally{if(generation===accessGeneration)accessBusy=false}
}
async function reloadCloud(){
 if(!cloudToken)return;await pending;clearCloudMemory();applyAccess();
 try{await loadCloud({allowMigration:false})}catch(error){openAccessDialog(passwordMessage(error))}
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
 e.preventDefault();if(accessBusy)return;accessBusy=true;const password=q('accessPassword').value;q('accessPassword').value='';q('accessSubmit').disabled=true;accessMessage.textContent='';
 try{await unlockVault(password)}catch(error){accessMessage.textContent=passwordMessage(error);q('accessPassword').focus()}finally{accessBusy=false;q('accessSubmit').disabled=false}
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
function getCards(path){return path.length?(getNode(path)?.children||[]):characters}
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
 if(!parentPath.length){await persist(items);characters.push(...items)}
 else await updateNode(parentPath,c=>({...c,children:[...c.children,...items]}))
}
async function removeCard(path){
 if(!path.length)return;
 if(path.length===1){
  const c=getNode(path);if(!c)throw Error('Card unavailable');
  await persist([c],true);characters=characters.filter(old=>old.id!==c.id)
 }else await updateNode(path.slice(0,-1),c=>({...c,children:c.children.filter(child=>child.id!==path.at(-1))}))
}
function openSheet(path){if(!getNode(path))return;activePath=[...path];render();window.scrollTo(0,0)}
function closeSheet(){if(!activePath.length)return;activePath=activePath.slice(0,-1);render();window.scrollTo(0,0)}
function render(){
 if(!cloudLoaded){app.replaceChildren();return}
 if(readerCleanup)readerCleanup();readerCleanup=null;if(reorderSession)abortReorder();clearNativeSort();if(panelDrag){panelDrag.tab.classList.remove('panel-dragging');panelDrag=null}clearInsertionMarker();clearDragHighlight();
 while(activePath.length&&!getNode(activePath))activePath.pop();
 if(!editor.open)releaseUrls();
 app.replaceChildren();app.classList.toggle('comic-workspace-shell',workspaceMode==='comic');
 if(workspaceMode==='vault')renderGrid(activePath);else if(workspaceMode==='comics')renderComicLibrary();else renderComic();
 renderSidebar();scheduleViewSave()
}
function toolbar(left,...right){const bar=create('div','toolbar'),actions=create('div','toolbar-actions'),nav=create('div','toolbar-left');nav.append(makeButton('panelLeft','Toggle sidebar','circle sidebar-toggle',toggleSidebar));if(left)nav.append(left);bar.append(nav);actions.append(...right);actions.append(accessButton());bar.append(actions);return bar}
function pick(target){if(target.kind==='editor'){q('editorPhotoInput').click();return}pickerTarget=target;input.click()}
function setDropTarget(card,path){card._dropTarget={kind:'card',path:[...path]};card.dataset.dropTarget='true';card.dataset.cardKey=path.at(-1)}
function markIndex(key,count){return count?Math.min(visible.get(key)||0,count-1):0}
function shake(frame){frame.classList.remove('shaking');void frame.offsetWidth;frame.classList.add('shaking');frame.addEventListener('animationend',()=>frame.classList.remove('shaking'),{once:true})}
function blockText(card,preview=false,editAction=null){
 const value=textValue(card),content=makeButton('body',value?'Copy '+(card.title||'card'):'Edit card',preview?'block-preview':'block-content',()=>value?copyText(value):editAction?.());
 content.replaceChildren();const title=create('span','block-title'),body=create('span','block-body');title.textContent=card.title||'';body.textContent=card.text||'';
 if(title.textContent)content.append(title);if(body.textContent)content.append(body);return content
}
function makeCard(node,path){
 const card=create('article','vault-card');setDropTarget(card,path);
 const frame=create('div','card-frame'),key=pathKey(path),available=node.images,labels=node.imageLabels;
 let current=markIndex(key,available.length),side=0,flipping=false,flipTimer=0;
 const pill=makeButton('copy',available.length?'Copy visible image':'Copy block','copy-pill');
 pill.disabled=!available.length&&!textValue(node);
 if(!available.length)frame.append(blockText(node,false,()=>showEditor(path)));
 else{
  if(hasText(node))frame.classList.add('has-preview');
  const flip=makeButton('image','Flip image','flip-area');flip.replaceChildren();
  const inner=create('span','flip-inner'),faces=[create('span','face front'),create('span','face back')];
  function fill(face,index){
   face.replaceChildren();const blob=available[index],label=labels[index]||'';if(!blob)return;
   const img=create('img');durableImageSource(img,blob);img.alt=label;img.draggable=canEdit();
   img.addEventListener('dragstart',event=>{
    if(flipping||index!==current){event.preventDefault();return}
    draggedImage={blob,key,label,path:[...path],index};event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/x-character-vault-image','1')
   });
   img.addEventListener('dragend',()=>{draggedImage=null;clearDragHighlight()});
   face.append(img);
   if(label){const caption=create('span','image-label');caption.textContent=label;face.append(caption)}
  }
  fill(faces[0],current);if(available.length>1)fill(faces[1],(current+1)%available.length);
  inner.append(...faces);flip.append(inner);frame.append(flip);
  flip.addEventListener('click',()=>{
   if(flipping)return;if(available.length<2){shake(frame);return}
   const next=(current+1)%available.length;side=1-side;fill(faces[side],next);current=next;visible.set(key,current);
   flipping=true;inner.classList.toggle('flipped',side===1);
   const finish=()=>{flipping=false;clearTimeout(flipTimer);inner.removeEventListener('transitionend',finish)};
   inner.addEventListener('transitionend',finish);flipTimer=setTimeout(finish,reduceMotion()?0:460)
  });
  if(hasText(node))frame.append(blockText(node,true))
 }
 frame.append(makeButton('trash','Delete card','circle small card-delete danger',()=>askDelete(path)));
 pill.addEventListener('click',()=>{const blob=available[current];if(blob)copyImage(blob,pill);else if(textValue(node))copyText(textValue(node),pill)});
 const actions=create('div','card-actions'),grip=makeButton('grip','Drag to reorder card','circle small grab-handle');wireReorderGrip(grip,card);
 actions.append(grip,makeButton('imagePlus','Add images to card','circle small',()=>pick({kind:'card',path:[...path]})),makeButton('arrow','Open card sheet','circle small open-sheet',()=>openSheet(path)),makeButton('edit','Edit card','circle small',()=>showEditor(path)));
 card.append(frame,pill,actions);return card
}
function renderGrid(path){
 app.setAttribute('aria-label',path.length?'Card sheet':'Character gallery');
 const items=getCards(path),parent=[...path],plus=makeButton('plus','Add card','circle',()=>showEditor(null,parent));
 const back=path.length?makeButton('back','Back one level','circle',closeSheet):null;
 app.append(toolbar(back,...(items.length?[plus]:[])));
 if(!items.length){const empty=create('div','empty');empty.append(makeButton('plus','Add card','circle large',()=>showEditor(null,parent)));app.append(empty);return}
 const grid=create('div','gallery');grid._orderScope={path:parent};
 for(const node of items)grid.append(makeCard(node,[...parent,node.id]));
 app.append(grid)
}
function saveOrder(grid){
 const scope=grid._orderScope,keys=Array.from(grid.children,node=>node.dataset.cardKey);if(!scope)return;
 if(scope.comic){reorderComics(grid,scope,keys);return}
 const parentPath=[...scope.path];
 queue(async()=>{
  if(!parentPath.length){
   const sorted=orderByKeys(characters,keys,c=>c.id),records=sorted.map((c,i)=>({...c,galleryOrder:i}));await persist(records);characters=records
  }else await updateNode(parentPath,c=>({...c,children:orderByKeys(c.children,keys,child=>child.id)}));
  if(!grid.isConnected&&pathKey(activePath)===pathKey(parentPath))render()
 }).catch(()=>{render();feedback(false)})
}
function reduceMotion(){return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
function keysOfGrid(grid){return Array.from(grid.children,node=>node.dataset.cardKey)}
function moveCardTo(grid,card,index,animate=true){
 const cards=Array.from(grid.children),from=cards.indexOf(card);
 const minimum=minimumInsertion(grid);if(grid._orderScope?.comic==='sections'&&card.dataset.cardKey==='original')return false;index=Math.max(minimum,Math.min(cards.length-1,index));if(from<0||index===from)return false;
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
function minimumInsertion(grid){return grid._orderScope?.comic==='sections'&&grid.children[0]?.dataset.cardKey==='original'?1:0}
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
 clearInsertionMarker();session.ghost?.remove();
 session.card.classList.remove('reorder-placeholder');
 document.body.classList.remove('reordering');
 try{if(session.grid.hasPointerCapture?.(session.pointerId))session.grid.releasePointerCapture(session.pointerId)}catch{}
 if(reorderSession===session)reorderSession=null
}
function abortReorder(){
 const session=reorderSession;if(!session)return;
 if(!session.landing)restoreGrid(session);
 cleanReorder(session)
}
function wireReorderGrip(handle,card){
 if(!canEdit())return;
 handle.addEventListener('pointerdown',e=>{
  if(e.isPrimary===false||e.button!==0||editor.open||comicEditor.open||categoryDialog.open||confirm.open)return;
  if(reorderSession?.landing)cleanReorder(reorderSession);
  if(reorderSession)return;
  const grid=card.parentNode;if(!grid||grid.children.length<2)return;
  e.preventDefault();handle.focus({preventScroll:true});
  const rect=card.getBoundingClientRect();
  reorderSession={card,grid,handle,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,offsetX:e.clientX-rect.left,offsetY:e.clientY-rect.top,width:rect.width,height:rect.height,initial:Array.from(grid.children),initialKeys:keysOfGrid(grid),lifted:false,landing:false};
  try{grid.setPointerCapture(e.pointerId)}catch{}
 });
 handle.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||reorderSession)return;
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
 const ghost=create('div','drag-ghost'),clone=session.card.cloneNode(true);
 ghost.setAttribute('aria-hidden','true');ghost.inert=true;
 clone.removeAttribute('data-drop-target');clone.removeAttribute('data-card-key');clone.style.width='100%';
 ghost.style.width=session.width+'px';ghost.append(clone);document.body.append(ghost);session.ghost=ghost;
 ghostPosition(session,session.x-session.offsetX,session.y-session.offsetY);
 session.card.classList.add('reorder-placeholder');document.body.classList.add('reordering');
 // Delay the lifted class until the base position is painted, for a visible pickup.
 session.liftFrame=requestAnimationFrame(()=>{if(reorderSession===session&&!session.landing){ghost.getBoundingClientRect();ghost.classList.add('lifted')}});
 session.scrollFrame=requestAnimationFrame(()=>scrollDuringReorder(session))
}
function updateReorder(session){
 ghostPosition(session,session.x-session.offsetX,session.y-session.offsetY);
 session.destination=insertionSlot(session.grid,session.card,session.x,session.y,{horizontal:session.grid._orderScope?.sidebar?false:null,minSlot:minimumInsertion(session.grid)});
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
 e.preventDefault();session.x=e.clientX;session.y=e.clientY;updateReorder(session);
 clearInsertionMarker();if(session.destination)moveCardTo(session.grid,session.card,session.destination.index);
 session.landing=true;if(session.scrollFrame)cancelAnimationFrame(session.scrollFrame);if(session.liftFrame)cancelAnimationFrame(session.liftFrame);
 const target=session.card.getBoundingClientRect();session.ghost.classList.add('landing');ghostPosition(session,target.left,target.top);
 if(keysOfGrid(session.grid).join('|')!==session.initialKeys.join('|'))saveOrder(session.grid);
 if(reduceMotion())cleanReorder(session);else session.finishTimer=setTimeout(()=>cleanReorder(session),240)
}
window.addEventListener('pointermove',onReorderMove,{passive:false});
window.addEventListener('pointerup',onReorderUp,{passive:false});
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
 queue(async()=>{
  const {images,labels,invalid}=await collectImages(files,sourceLabels);
  if(!images.length){feedback(false);return}
  if(target.kind==='background'){
   const parent=target.path,added=images.map((image,i)=>parent.length?newCard([image],[labels[i]]):{...rootCard([image],[labels[i]]),createdAt:Date.now()+i});
   await appendCards(parent,added)
  }else if(target.kind==='card'){
   await updateNode(target.path,c=>{
    const all=[...c.images,...images],allLabels=[...c.imageLabels,...labels];
    if(target.path.length===1)return addOverflowImages({...c,images:all.slice(0,2),imageLabels:allLabels.slice(0,2)},all.slice(2),allLabels.slice(2));
    return {...c,images:all,imageLabels:allLabels}
   })
  }
  render();feedback(!invalid)
 }).catch(()=>feedback(false))
}
input.addEventListener('change',()=>{const files=Array.from(input.files||[]),target=pickerTarget;input.value='';pickerTarget=null;addImages(files,target)});
q('editorPhotoInput').addEventListener('change',()=>{const field=q('editorPhotoInput'),files=Array.from(field.files||[]);field.value='';addEditorImages(files,[])});
function showEditor(path=null,parentPath=activePath){
 const node=path?getNode(path):null;if(path&&!node)return;
 editTarget={path:path?[...path]:null,parentPath:[...parentPath]};draftVersion++;
 editDraft=node?node.images.map((blob,i)=>({blob,label:node.imageLabels[i]||'',added:false})):[];
 q('blockTitle').value=node?.title||'';q('blockText').value=node?.text||'';q('saveEditor').disabled=false;
 renderEditorImages();editor.showModal();q('blockTitle').focus()
}
function renderEditorImages(){
 const list=q('editorImages');list.replaceChildren();
 for(const item of editDraft){
  const mini=create('div','editor-mini'),preview=create('div','editor-mini-preview'),img=create('img');durableImageSource(img,item.blob);img.alt=item.label||'';img.draggable=false;
  preview.append(img,makeButton('x','Remove image from this card','circle small editor-remove',()=>{editDraft=editDraft.filter(v=>v!==item);renderEditorImages()}));
  const label=create('input','editor-image-label');label.type='text';label.value=item.label;label.placeholder='Label';label.maxLength=160;label.setAttribute('aria-label','Image label');label.addEventListener('input',()=>{item.label=label.value});
  mini.append(preview,label);list.append(mini)
 }
 const add=makeButton('imagePlus','Add images','editor-add',()=>pick({kind:'editor'}));list.append(add)
}
async function addEditorImages(files,sourceLabels){
 if(!editor.open)return;const version=draftVersion;draftLoading++;q('saveEditor').disabled=true;
 try{
  const {images,labels,invalid}=await collectImages(files,sourceLabels);
  if(version!==draftVersion||!editor.open)return;
  editDraft.push(...images.map((blob,i)=>({blob,label:labels[i],added:true})));renderEditorImages();
  if(invalid)feedback(false)
 }catch{feedback(false)}finally{draftLoading--;if(!draftLoading&&editor.open)q('saveEditor').disabled=false}
}
q('cancelEditor').addEventListener('click',()=>editor.close());
editor.addEventListener('close',()=>{draftVersion++;editDraft=[];editTarget=null;q('editorImages').replaceChildren()});
q('editorForm').addEventListener('submit',e=>{
 e.preventDefault();const d=editTarget;if(!d||draftLoading)return;
 const title=q('blockTitle').value.trim(),text=q('blockText').value,draft=editDraft.map(item=>({...item,label:item.label.trim().slice(0,160)}));
 const images=draft.map(i=>i.blob),labels=draft.map(i=>i.label);q('saveEditor').disabled=true;
 queue(async()=>{
  if(d.path){
   await updateNode(d.path,c=>{
    const updated={...c,title,text,images:d.path.length===1?images.slice(0,2):images,imageLabels:d.path.length===1?labels.slice(0,2):labels};
    if(d.path.length!==1)return updated;
    return addOverflowImages(updated,images.slice(2),labels.slice(2))
   });
   visible.delete(pathKey(d.path))
  }else{
   const card=d.parentPath.length?newCard(images,labels,title,text):rootCard(images,labels,title,text);
   await appendCards(d.parentPath,[card])
  }
  editor.close();render();feedback(true)
 }).catch(()=>feedback(false)).finally(()=>q('saveEditor').disabled=false)
});
function askDelete(path){comicDeleteTarget=null;deletion=[...path];confirm.showModal();q('cancelDelete').focus()}
q('cancelDelete').addEventListener('click',()=>confirm.close());
q('confirmDelete').addEventListener('click',()=>{
 const path=deletion,comicTarget=comicDeleteTarget;if(!path&&!comicTarget)return;q('confirmDelete').disabled=true;
 queue(async()=>{if(comicTarget){await removeComicTarget(comicTarget);comicDeleteTarget=null}else{await removeCard(path);visible.delete(pathKey(path))}confirm.close();render();feedback(true)}).catch(()=>feedback(false)).finally(()=>q('confirmDelete').disabled=false)
});
async function copyText(text,pill=null){if(!canEdit())return;
 try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else{const field=create('textarea');field.value=text;field.style.cssText='position:fixed;opacity:0;left:0;top:0';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw Error('Copy failed')}if(pill)pillFeedback(pill,true);else feedback(true)}
 catch{if(pill)pillFeedback(pill,false);else feedback(false)}
}
async function pngBlob(blob){
 if(blob.type==='image/png')return blob;
 const url=URL.createObjectURL(blob);try{const img=new Image;await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});const canvas=create('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(img,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('Conversion failed')),'image/png'))}finally{URL.revokeObjectURL(url)}
}
async function copyImage(blob,pill){if(!canEdit())return;try{if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('Image clipboard unavailable');await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob(blob)})]);pillFeedback(pill,true)}catch{pillFeedback(pill,false)}}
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
function moveVaultImage(source,target){
 if(!source.path||source.key===pathKey(target.path))return;
 queue(async()=>{
  const original=getNode(source.path);if(!original||original.images[source.index]!==source.blob)throw Error('Image no longer available');
  if(target.kind==='card'&&target.path.length===1&&getNode(target.path)?.images.length>=2)throw Error('The outside card already has two images');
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
   if(target.kind==='card')next=treeChange(next,target.path,c=>({...c,images:[...c.images,source.blob],imageLabels:[...c.imageLabels,source.label||'']}));
   else next=treeAppend(next,target.path,target.path.length?newCard([source.blob],[source.label]):rootCard([source.blob],[source.label]))
  }
  await commitVault(orderedRoots(next));visible.delete(source.key);render();feedback(true)
 }).catch(error=>{console.warn(error);feedback(false)})
}
// Comic library: one independent, ordered page collection per panel.
const PANELS=['original','outline','layout','scripts','drafts','background','completed'];
const PANEL_NAMES={original:'Original',outline:'Outline',layout:'Layout',scripts:'Scripts',drafts:'Drafts',background:'Background',completed:'Completed'};
function panelOrderFor(p){
 const order=['original'];
 for(const key of [...(Array.isArray(p?.panelOrder)?p.panelOrder:[]),...PANELS]){
  const normalized=key==='full'?'completed':key;
  if(PANELS.includes(normalized)&&!order.includes(normalized))order.push(normalized)
 }
 return order
}
function emptyPanels(){return Object.fromEntries(PANELS.map(key=>[key,[]]))}
let comics=[],workspaceMode='vault',sidebarOpen=false,activeComicId=null,comicPanel='original',comicEditMode=false,comicPageId=null,comicPickerTarget=null,comicEditTarget=null,comicDeleteTarget=null,pdfEnginePromise=null,busyCount=0;
const comicEditor=q('comicEditorDialog'),comicInput=q('comicInput'),drawer=q('sidebar'),categoryDialog=q('categoryDialog');
let importChoice=null,nativeSort=null,panelDrag=null;
function setBusy(message){busyCount++;q('busyMessage').textContent=message;q('busy').classList.add('show')}
function clearBusy(){busyCount=Math.max(0,busyCount-1);if(!busyCount)q('busy').classList.remove('show')}
function comicStore(records,remove=false){return persist(records,remove,'comics')}
function projectById(id){return comics.find(c=>c.id===id)}
function newProject(title='Untitled'){return {id:uid(),title,createdAt:Date.now(),connectedSchema:1,panelOrder:[...PANELS],panels:emptyPanels(),sectionTitles:{},notes:{}}}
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
 return {...p,title:String(p.title||'Untitled'),panelOrder:panelOrderFor(p),panels,sectionTitles,notes:p.notes&&typeof p.notes==='object'?{...p.notes}:{}}
}
function sharedComic(){return comics[0]||null}
function sectionTaken(p,key){return !!p&&(Object.prototype.hasOwnProperty.call(p.sectionTitles||{},key)||!!p.panels?.[key]?.length)}
function sectionTitle(p,key){return p?.sectionTitles?.[key]||PANEL_NAMES[key]}
function assignedSections(p){return p?panelOrderFor(p).filter(key=>sectionTaken(p,key)):[]}
function sectionPreview(p,key){for(const page of p.panels[key])if(page.preview||page.image)return page.preview||page.image;return null}
function freeSections(p){return PANELS.filter(key=>!sectionTaken(p,key))}
async function connectOldComics(){
 if(!comics.length)return;
 if(comics.length===1&&comics[0].connectedSchema===1)return;
 const old=[...comics],base=old.find(p=>p.connectedSchema===1)||old.find(p=>sectionTaken(p,'original'))||old[0];
 const linked={...base,connectedSchema:1,sectionTitles:{},panels:emptyPanels(),notes:{},legacyComicIds:[...new Set(old.flatMap(p=>[p.id,...(p.legacyComicIds||[])]))]};
 const seen=Object.fromEntries(PANELS.map(key=>[key,new Set()]));
 const ordered=[base,...old.filter(p=>p!==base)];
 for(const project of ordered){
  for(const key of PANELS){
   if(sectionTaken(project,key)&&!sectionTaken(linked,key))linked.sectionTitles[key]=sectionTitle(project,key);
   for(const page of project.panels[key])if(!seen[key].has(page.id)){seen[key].add(page.id);linked.panels[key].push(page)}
   const note=project.notes?.[key];if(typeof note==='string'&&note.trim()&&!linked.notes[key]?.includes(note))linked.notes[key]=[linked.notes[key],note].filter(Boolean).join('\n\n')
  }
 }
 // Keep blank legacy cards instead of silently discarding a named document.
 for(const project of ordered.filter(p=>!assignedSections(p).length&&p.connectedSchema!==1)){
  const key=freeSections(linked)[0];
  if(key)linked.sectionTitles[key]=project.title;
  else linked.notes.original=[linked.notes.original,'Previous document: '+project.title].filter(Boolean).join('\n\n')
 }
 await commitComicCollection([linked])
}
async function putSharedComic(next){
 if(sharedComic())await updateComic(sharedComic().id,()=>next);
 else{await comicStore([next]);comics=[next]}
}
function setSidebar(open){sidebarOpen=open;document.body.classList.toggle('sidebar-open',open);drawer.hidden=!open;q('sidebarScrim').hidden=!open;renderSidebar()}
function toggleSidebar(){setSidebar(!sidebarOpen)}
function renderSidebar(){
 drawer.replaceChildren();const top=create('div','sidebar-top');const label=create('strong');label.textContent='Vault';top.append(label,makeButton('x','Close sidebar','circle small',()=>setSidebar(false)));drawer.append(top);
 const vault=makeButton('cards','Character vault','drawer-nav',()=>{workspaceMode='vault';setSidebar(false);render()});vault.append(document.createTextNode('Characters'));
 const library=makeButton('book','Comic library','drawer-nav',()=>{workspaceMode='comics';activeComicId=null;setSidebar(false);render()});library.append(document.createTextNode('Comic library'));
 vault.classList.toggle('selected',workspaceMode==='vault');library.classList.toggle('selected',workspaceMode!=='vault');drawer.append(vault,library);
 const line=create('div','drawer-divider');drawer.append(line);
 const list=create('div','drawer-projects'),p=sharedComic();list._orderScope={comic:'sections',projectId:p?.id,sidebar:true};
 for(const key of assignedSections(p)){
  const titleValue=sectionTitle(p,key),row=create('div','drawer-project');row.dataset.cardKey=key;row.dataset.comicTarget='true';row._comicTarget={kind:'section',projectId:p.id,panel:key};
  const grip=makeButton('grip','Drag to reorder '+PANEL_NAMES[key],'circle small grab-handle');
  if(key==='original'){grip.disabled=true;grip.setAttribute('aria-label','Original order is locked')}else{wireReorderGrip(grip,row);wireNativeSort(row)}
  const open=create('button','drawer-project-open');open.type='button';const preview=sectionPreview(p,key);
  if(preview){const img=create('img');durableImageSource(img,preview);img.alt='';img.draggable=false;open.append(img)}else{const symbol=create('span','drawer-file');symbol.innerHTML=icon('file');open.append(symbol)}
  const label=create('div','drawer-section-label'),category=create('div','drawer-section-type'),title=create('div','drawer-section-title');
  category.textContent=PANEL_NAMES[key];title.textContent=titleValue;label.append(category,title);open.append(label);open.setAttribute('aria-label','Open '+PANEL_NAMES[key]+' — '+titleValue);
  open.addEventListener('click',()=>{setSidebar(false);openComic(p.id,key)});
  const actions=create('div','drawer-project-actions');actions.append(makeButton('edit','Rename '+PANEL_NAMES[key],'circle small',()=>showComicEditor({kind:'section',projectId:p.id,panel:key})),makeButton('trash','Delete '+PANEL_NAMES[key],'circle small danger',()=>askComicDelete({kind:'section',projectId:p.id,panel:key})));
  row.append(grip,open,actions);list.append(row)
 }
 drawer.append(list);
 const drop=makeButton('upload','Import PDF','drawer-import',()=>pickComic({kind:'library'}));drop.append(document.createTextNode('Drop PDFs here'));drawer.append(drop);
 
}
q('sidebarScrim').addEventListener('click',()=>setSidebar(false));
function goComicLibrary(){workspaceMode='comics';activeComicId=null;comicPageId=null;render();window.scrollTo(0,0)}
function openComic(id,key){const p=projectById(id)||sharedComic();if(!p)return;workspaceMode='comic';activeComicId=p.id;comicPanel=PANELS.includes(key)?key:assignedSections(p)[0]||'original';comicEditMode=false;comicPageId=null;render();window.scrollTo(0,0)}
function projectTitle(p){const el=create('div','comic-title');el.textContent=sectionTitle(p,comicPanel);return el}
function pickComic(target){comicPickerTarget=target;comicInput.click()}
comicInput.addEventListener('change',()=>{const files=Array.from(comicInput.files||[]),target=comicPickerTarget;comicInput.value='';comicPickerTarget=null;if(target)requestComicImport(files,target)});
function fileTitle(file){return (file.name||'Page').replace(/\.[^.]+$/,'').trim()||'Page'}
const isPdf=file=>file?.type==='application/pdf'||/\.pdf$/i.test(file?.name||'');
function pageFromImage(blob,title){return {id:uid(),kind:'image',title,text:'',image:blob,preview:blob}}
function pageFromText(title,text){return {id:uid(),kind:'text',title,text}}
function makeComicCard({record,preview,title,text='',category='',scope,onOpen,onAdd,onEdit,onDelete}){
 const card=create('article','vault-card');card.dataset.cardKey=record.id;card._comicTarget=scope;card.dataset.comicTarget='true';
 const frame=create('div','card-frame'),value=text||title||'';
 const pill=makeButton('copy',preview?'Copy preview':'Copy text','copy-pill');pill.disabled=!preview&&!value;
 if(preview){
  frame.classList.add('has-preview');const image=create('div','comic-card-image'),img=create('img');durableImageSource(img,preview);img.alt=title;img.draggable=false;image.append(img);frame.append(image);if(category){image.classList.add('open-document-preview');image.addEventListener('click',onOpen)}
  const summary=makeButton('body','Copy title or text','block-preview comic-preview'+(category?' labeled-document':''),()=>copyText(value));summary.replaceChildren();if(category){const label=create('span','comic-category-label');label.textContent=category;summary.append(label)}const heading=create('span','block-title');heading.textContent=title||'Page';summary.append(heading);if(text){const body=create('span','block-body');body.textContent=text;summary.append(body)}frame.append(summary)
 }else{
  const content=blockText({title,text},false,onEdit);if(category){const label=create('span','comic-category-label blank-category');label.textContent=category;content.append(label)}if(!title&&!text){const i=create('span','file-placeholder');i.innerHTML=icon('file');content.append(i)}frame.append(content)
 }
 frame.append(makeButton('trash','Delete card','circle small card-delete danger',onDelete));
 pill.addEventListener('click',()=>preview?copyImage(preview,pill):copyText(value,pill));
 const actions=create('div','card-actions'),grip=makeButton('grip','Drag to reorder card','circle small grab-handle'),locked=(scope.kind==='page'||scope.kind==='section')&&scope.panel==='original';
 if(locked){grip.disabled=true;grip.setAttribute('aria-label','Original page order is locked')}else{wireReorderGrip(grip,card);wireNativeSort(card)}
 actions.append(grip,makeButton('imagePlus','Add pages','circle small',onAdd),makeButton('arrow','Open','circle small open-sheet',onOpen),makeButton('edit','Edit','circle small',onEdit));
 card.append(frame,pill,actions);return card
}
function renderComicLibrary(){
 app.setAttribute('aria-label','Comic library');app.append(toolbar(null,makeButton('upload','Import PDF or images','circle',()=>pickComic({kind:'library'})),makeButton('plus','New document','circle',requestNewSection)));
 const heading=create('div','library-heading');heading.textContent='Comic library';app.append(heading);
 const p=sharedComic(),keys=assignedSections(p);
 if(!keys.length){const empty=create('div','comic-empty');empty.append(makeButton('upload','Import PDFs','circle large',()=>pickComic({kind:'library'})));app.append(empty);return}
 const grid=create('div','gallery');grid._orderScope={comic:'sections',projectId:p.id};
 for(const key of keys)grid.append(makeComicCard({record:{id:key},preview:sectionPreview(p,key),title:sectionTitle(p,key),category:PANEL_NAMES[key],scope:{kind:'section',projectId:p.id,panel:key},onOpen:()=>openComic(p.id,key),onAdd:()=>pickComic({kind:'panel',projectId:p.id,panel:key}),onEdit:()=>showComicEditor({kind:'section',projectId:p.id,panel:key}),onDelete:()=>askComicDelete({kind:'section',projectId:p.id,panel:key})}));
 app.append(grid)
}
function panelPills(p){
 const group=create('div','panel-pills');group.setAttribute('role','tablist');group.setAttribute('aria-label','Comic sections');
 for(const key of panelOrderFor(p)){
  const tab=create('button','panel-pill');tab.type='button';tab.textContent=PANEL_NAMES[key];tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(comicPanel===key));tab.classList.toggle('selected',comicPanel===key);tab.classList.toggle('unassigned',!sectionTaken(p,key));
  tab.addEventListener('click',()=>{if(panelDrag)return;comicPanel=key;comicPageId=null;render();window.scrollTo(0,0)});
  if(key!=='original'&&canEdit()){
   tab.draggable=true;
   tab.addEventListener('dragstart',e=>{
    if(reorderSession||nativeSort){e.preventDefault();return}
    panelDrag={projectId:p.id,key,tab,group};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-vault-section',key);e.dataTransfer.setData('text/plain',PANEL_NAMES[key]);tab.classList.add('panel-dragging')
   });
   tab.addEventListener('dragend',()=>{if(panelDrag?.tab===tab)panelDrag=null;tab.classList.remove('panel-dragging');clearInsertionMarker()});
   tab.addEventListener('keydown',e=>{
    if(!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const order=panelOrderFor(projectById(p.id)),i=order.indexOf(key),next=i+(e.key==='ArrowLeft'?-1:1);if(next>0&&next<order.length)movePanel(p.id,key,order[next])
   })
  }
  group.append(tab)
 }
 group.addEventListener('dragover',e=>{
  if(panelDrag?.projectId!==p.id)return;e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='move';
  paintInsertion(insertionSlot(group,panelDrag.tab,e.clientX,e.clientY,{horizontal:true,minSlot:1,target:e.target}))
 });
 group.addEventListener('dragleave',e=>{if(panelDrag&&!insideElement(e.relatedTarget,group))clearInsertionMarker()});
 group.addEventListener('drop',e=>{
  if(panelDrag?.projectId!==p.id)return;e.preventDefault();e.stopPropagation();
  const drag=panelDrag,destination=insertionSlot(group,drag.tab,e.clientX,e.clientY,{horizontal:true,minSlot:1,target:e.target});
  drag.tab.classList.remove('panel-dragging');panelDrag=null;clearInsertionMarker();
  if(destination)movePanelToIndex(p.id,drag.key,destination.index)
 });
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
   const notes={...current.notes,[to]:[current.notes[to],current.notes[from]].filter(Boolean).join('\n\n')};delete notes[from];
   return {...current,sectionTitles,notes,panels:{...current.panels,[from]:[],[to]:current.panels[from]}}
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
 controls.append(makeButton('upload','Add PDF or images','circle small',()=>pickComic({kind:'panel',projectId:p.id,panel:comicPanel})),makeButton('plus','Add text page','circle small',()=>showComicEditor({kind:'page',projectId:p.id,panel:comicPanel})),makeButton(comicEditMode?'check':'edit',comicEditMode?'Read pages':'Edit page order','circle small',()=>{comicEditMode=!comicEditMode;comicPageId=null;render()}),exportSelect(p));if(comicEditMode&&comicPanel!=='original'&&p.panels[comicPanel].length&&!comicPageId)controls.append(moveContentsSelect(p));return controls
}
function renderPageBody(page,large=true){
 const paper=create('div','reader-page');paper.dataset.readerPage=page.id;
 if(page.preview||page.image){
  const image=create('img','reader-art');durableImageSource(image,page.preview||page.image);image.alt=page.title||'Page';image.loading='lazy';image.draggable=false;if(page.width&&page.height){image.width=Math.round(page.width);image.height=Math.round(page.height)}paper.append(image);
  if(page.pdf&&large){const row=create('div','reader-page-tools');row.append(makeButton('file','Open original PDF page','circle small',()=>openPdfBlob(page.pdf)));paper.append(row)}
 }else if(page.pdf){
  if(brokenBlobs.has(page.pdf)){const image=create('img','reader-art');showMissingImage(image);paper.append(image)}else{const embed=create('object','reader-embed');embed.type='application/pdf';embed.data=objectUrl(page.pdf);paper.append(embed)}
 }
 if(page.text||(!page.preview&&!page.image&&!page.pdf)){
  const manuscript=create('div','manuscript-paper');if(page.title){const title=create('h3');title.textContent=page.title;manuscript.append(title)}const body=create('div');body.textContent=page.text||'';manuscript.append(body);paper.append(manuscript)
 }
 return paper
}
function renderComic(){
 const p=projectById(activeComicId);if(!p){workspaceMode='comics';renderComicLibrary();return}
 const pages=p.panels[comicPanel],page=pages.find(x=>x.id===comicPageId);
 app.setAttribute('aria-label',sectionTitle(p,comicPanel)+' '+PANEL_NAMES[comicPanel]);
 const back=makeButton('back','Back','circle',()=>{if(comicPageId){comicPageId=null;render()}else goComicLibrary()});
 const bar=toolbar(back,comicPanelControls(p));bar.classList.add('comic-toolbar');
 const [nav,actions]=bar.children,title=projectTitle(p);title.title=sectionTitle(p,comicPanel);nav.append(title);
 bar.insertBefore(panelPills(p),actions);app.append(bar);
 if(page||!comicEditMode||!pages.length){renderReadingWorkspace(p,pages,page?.id||null);return}
 const grid=create('div','gallery');grid._orderScope={comic:'pages',projectId:p.id,panel:comicPanel};
 for(const page of pages)grid.append(makeComicCard({record:page,preview:page.preview||page.image,title:page.title,text:page.text,scope:{kind:'page',projectId:p.id,panel:comicPanel,pageId:page.id},onOpen:()=>{comicPageId=page.id;render()},onAdd:()=>pickComic({kind:'panel',projectId:p.id,panel:comicPanel,afterId:comicPanel==='original'?null:page.id}),onEdit:()=>showComicEditor({kind:'page',projectId:p.id,panel:comicPanel,pageId:page.id}),onDelete:()=>askComicDelete({kind:'page',projectId:p.id,panel:comicPanel,pageId:page.id})}));
 renderEditingWorkspace(p,grid,pages)
}
function openPdfBlob(blob){if(brokenBlobs.has(blob))return;const url=URL.createObjectURL(blob);const a=create('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
async function updateComic(id,fn){const p=projectById(id);if(!p)throw Error('Comic unavailable');const next=fn(p);await comicStore([next]);comics=comics.map(c=>c.id===id?next:c)}
function reorderComics(grid,scope,keys){
 if(scope.comic==='pages'&&scope.panel==='original'){render();return}
 queue(async()=>{
  if(scope.comic==='sections'){
   await updateComic(scope.projectId,p=>{
    const occupied=assignedSections(p),ordered=orderByKeys(occupied,keys,key=>key).filter(key=>key!=='original');
    const panelOrder=panelOrderFor(p).map(key=>key==='original'||!occupied.includes(key)?key:ordered.shift());
    return {...p,panelOrder}
   })
  }else await updateComic(scope.projectId,p=>({...p,panels:{...p.panels,[scope.panel]:orderByKeys(p.panels[scope.panel],keys,c=>c.id)}}));
  if(scope.sidebar){
   // The live drawer order is already correct; update the main library grid
   // without replacing the dragged element before its landing animation.
   if(workspaceMode==='comics'){
    const other=Array.from(app.children).find(n=>n._orderScope?.comic==='sections');
    if(other)for(const row of orderByKeys(Array.from(other.children),keys,n=>n.dataset.cardKey))other.append(row)
   }
   if(!grid.isConnected)renderSidebar();if(workspaceMode==='comic')render()
  }else{renderSidebar();if(!grid.isConnected)render()}
 }).catch(()=>{render();feedback(false)})
}
function wireNativeSort(card){
 if(!canEdit())return;
 card.draggable=true;card.dataset.sortableCard='true';
 card.addEventListener('dragstart',e=>{
  const grid=card.parentNode;
  if(reorderSession||panelDrag||!grid||grid.children.length<2||grid._orderScope?.panel==='original'){e.preventDefault();return}
  nativeSort={card,grid,destination:null};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-vault-card-order',card.dataset.cardKey);e.dataTransfer.setData('text/plain',card.dataset.cardKey);
  card.classList.add('native-sort-lift')
 });
 card.addEventListener('dragend',()=>clearNativeSort())
}
function clearNativeSort(){
 if(!nativeSort)return;
 nativeSort.card.classList.remove('native-sort-lift');nativeSort=null;clearInsertionMarker()
}
function nativeSortTarget(e){return e.target instanceof Element?e.target.closest('[data-sortable-card]'):null}
window.addEventListener('dragover',e=>{
 if(!nativeSort)return;const sort=nativeSort;
 if(!insideElement(e.target,sort.grid)){sort.destination=null;clearInsertionMarker();return}
 e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='move';
 sort.destination=insertionSlot(sort.grid,sort.card,e.clientX,e.clientY,{horizontal:sort.grid._orderScope?.sidebar?false:null,minSlot:minimumInsertion(sort.grid),target:nativeSortTarget(e)});
 paintInsertion(sort.destination)
},true);
window.addEventListener('drop',e=>{
 if(!nativeSort)return;const sort=nativeSort,inside=insideElement(e.target,sort.grid);
 e.preventDefault();e.stopPropagation();
 const destination=inside?insertionSlot(sort.grid,sort.card,e.clientX,e.clientY,{horizontal:sort.grid._orderScope?.sidebar?false:null,minSlot:minimumInsertion(sort.grid),target:nativeSortTarget(e)}):null;
 clearNativeSort();if(destination&&moveCardTo(sort.grid,sort.card,destination.index))saveOrder(sort.grid)
},true);
window.addEventListener('dragend',()=>clearNativeSort(),true);
function showComicEditor(target){
 comicEditTarget={...target};const project=projectById(target.projectId)||sharedComic(),page=project?.panels[target.panel]?.find(x=>x.id===target.pageId);
 q('comicTitleInput').value=target.kind==='section'?(target.isNew?'':sectionTitle(project,target.panel)):page?.title||'';
 q('comicTextInput').value=page?.text||'';q('comicTextField').hidden=target.kind==='section';comicEditor.showModal();q('comicTitleInput').focus()
}
q('cancelComicEditor').addEventListener('click',()=>comicEditor.close());
q('comicEditorForm').addEventListener('submit',event=>{
 event.preventDefault();const target=comicEditTarget;if(!target)return;
 const title=q('comicTitleInput').value.trim()||(target.kind==='section'?PANEL_NAMES[target.panel]:'Untitled'),text=q('comicTextInput').value;
 q('saveComicEditor').disabled=true;
 queue(async()=>{
  if(target.kind==='section'){
   const p=sharedComic()||newProject(title);if(target.isNew&&sectionTaken(p,target.panel))throw Error('Section already assigned');
   await putSharedComic({...p,sectionTitles:{...p.sectionTitles,[target.panel]:title}})
  }else await updateComic(target.projectId,p=>{const pages=p.panels[target.panel];return {...p,sectionTitles:{...p.sectionTitles,[target.panel]:sectionTaken(p,target.panel)?sectionTitle(p,target.panel):PANEL_NAMES[target.panel]},panels:{...p.panels,[target.panel]:target.pageId?pages.map(page=>page.id===target.pageId?{...page,title,text}:page):[...pages,pageFromText(title,text)]}}});
  comicEditor.close();render();feedback(true)
 }).catch(()=>feedback(false)).finally(()=>q('saveComicEditor').disabled=false)
});
function askComicDelete(target){comicDeleteTarget={...target};deletion=null;confirm.showModal();q('cancelDelete').focus()}
async function removeComicTarget(target){
 if(target.kind==='section'){
  await updateComic(target.projectId,p=>{const sectionTitles={...p.sectionTitles},notes={...p.notes};delete sectionTitles[target.panel];delete notes[target.panel];
   return {...p,sectionTitles,notes,panels:{...p.panels,[target.panel]:[]}}
  });
  const key=noteKey(target.projectId,target.panel);clearTimeout(noteTimers.get(key));noteTimers.delete(key);noteDrafts.delete(key);
  if(comicPanel===target.panel)comicPageId=null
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
 if(!canEdit())return;
 if(categoryDialog.open)return;
 showSectionPicker([{name:'New document'}],{kind:'library'},[0],true)
}
function requestComicImport(files,target){
 if(!canEdit())return;
 if(!files.length||!target||categoryDialog.open)return;
 // Images dropped directly into a document are pages of that existing document,
 // not a second document assignment. PDFs and files added from the library get a unique section.
 const classify=files.map((file,i)=>isPdf(file)||target.kind==='library'?i:-1).filter(i=>i>=0);
 if(!classify.length){importComicFiles(files,target,files.map(()=>target.panel),[]);return}
 showSectionPicker(files,target,classify,false)
}
function showSectionPicker(files,target,classify,isNew){
 const p=sharedComic(),defaultPanel=PANELS.includes(target.panel)?target.panel:'original';
 const sections=files.map((file,i)=>classify.includes(i)?null:target.panel);
 if(classify.length===1){
  const free=freeSections(p);sections[classify[0]]=free.includes(defaultPanel)?defaultPanel:null
 }
 importChoice={files:[...files],target:{...target},sections,classify:[...classify],isNew,buttons:[]};
 const list=q('categoryChoices');list.replaceChildren();
 for(const index of classify){
  const file=files[index],item=create('div','import-category-item'),title=create('div','import-file-title');title.textContent=file.name||fileTitle(file);item.append(title);
  const group=create('div','panel-pills import-pills');group.setAttribute('role','radiogroup');group.setAttribute('aria-label','Section for '+fileTitle(file));
  for(const key of PANELS){
   const button=create('button','panel-pill');button.type='button';button.textContent=PANEL_NAMES[key];button.setAttribute('role','radio');
   button.addEventListener('click',()=>{if(!importChoice||button.disabled)return;importChoice.sections[index]=importChoice.sections[index]===key?null:key;refreshSectionPicker()});
   importChoice.buttons.push({index,key,button});group.append(button)
  }item.append(group);list.append(item)
 }
 const status=create('div','category-status');importChoice.status=status;list.append(status);refreshSectionPicker();categoryDialog.showModal()
}
function refreshSectionPicker(){
 const choice=importChoice;if(!choice)return;const p=sharedComic();
 for(const {index,key,button} of choice.buttons){
  const taken=sectionTaken(p,key)||choice.classify.some(other=>other!==index&&choice.sections[other]===key);
  const on=!taken&&choice.sections[index]===key;button.disabled=taken;button.classList.toggle('selected',on);button.setAttribute('aria-checked',String(on));button.title=taken?'Section already assigned':'';
 }
 const available=freeSections(p).length;
 choice.status.textContent=available===0?'All seven sections are assigned.':choice.classify.length>available?'Only '+available+' section'+(available===1?' is':'s are')+' available. Cancel and choose fewer files.':'';
 const valid=choice.classify.every(i=>PANELS.includes(choice.sections[i])&&!sectionTaken(p,choice.sections[i]))&&new Set(choice.classify.map(i=>choice.sections[i])).size===choice.classify.length;
 q('saveCategory').disabled=!valid
}
q('cancelCategory').addEventListener('click',()=>{importChoice=null;categoryDialog.close()});
categoryDialog.addEventListener('cancel',()=>{importChoice=null});
q('saveCategory').addEventListener('click',()=>{
 const choice=importChoice;if(!choice||q('saveCategory').disabled)return;importChoice=null;categoryDialog.close();
 if(choice.isNew){showComicEditor({kind:'section',projectId:sharedComic()?.id,panel:choice.sections[0],isNew:true});return}
 importComicFiles(choice.files,choice.target,choice.sections,choice.classify)
});
async function importComicFiles(files,target,sections=[],classify=files.map((file,i)=>isPdf(file)||target.kind==='library'?i:-1).filter(i=>i>=0)){
 if(!files.length||!target)return;
 setBusy('Importing pages…');
 queue(async()=>{
  const existing=sharedComic();
  // Revalidate the unique assignments in the write queue; rapid imports can't overwrite a slot.
  const reserved=classify.map(i=>sections[i]);
  if(reserved.some(key=>!PANELS.includes(key)||sectionTaken(existing,key))||new Set(reserved).size!==reserved.length)throw Error('Section already assigned');
  const additions=[];let errors=0,previewFailures=0;
  for(const [i,file] of files.entries()){
   try{
    let pages=[];
    if(isPdf(file))pages=await splitPdf(file);
    else if(await validImage(file))pages=[pageFromImage(await durableImage(file),fileTitle(file))];
    else throw Error('Unsupported file');
    previewFailures+=pages.filter(p=>p.kind==='pdf'&&!p.preview).length;
    const key=sections[i];if(!PANELS.includes(key))throw Error('No section selected');
    if(pages.length)additions.push({file,pages,section:key,assigned:classify.includes(i)})
   }catch(error){console.warn('Unable to import file',error);errors++}
  }
  if(!additions.length){feedback(false);return}
  const p=existing||newProject(fileTitle(additions[0].file)),panels=Object.fromEntries(PANELS.map(key=>[key,[...p.panels[key]]])),sectionTitles={...p.sectionTitles};
  // New document titles use the filename. Additional image pages keep the existing name.
  for(const item of additions.filter(item=>item.assigned))sectionTitles[item.section]=fileTitle(item.file);
  for(const key of PANELS){
   const items=additions.filter(item=>item.section===key);if(!items.length)continue;
   if(!Object.prototype.hasOwnProperty.call(sectionTitles,key))sectionTitles[key]=fileTitle(items[0].file);
   const current=panels[key],index=key!=='original'&&key===target.panel&&target.afterId?current.findIndex(c=>c.id===target.afterId):-1;
   current.splice(index<0?current.length:index+1,0,...items.flatMap(item=>item.pages))
  }
  await putSharedComic({...p,panels,sectionTitles});
  if(target.kind==='library'){workspaceMode='comics';activeComicId=null;comicPageId=null;setSidebar(false)}
  else if(workspaceMode==='comic'){activeComicId=p.id;comicPanel=additions[0].section;comicPageId=null}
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
 if(page.pdf){const source=await PDFLib.PDFDocument.load(await page.pdf.arrayBuffer());const copied=await doc.copyPages(source,source.getPageIndices());for(const p of copied)doc.addPage(p)}
 else if(page.image||page.preview){
  const blob=page.image||page.preview;let image;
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
  a.href=url;a.download=((panels.length===1?sectionTitle(latest,panels[0]):latest.title).replace(/[\\/:*?"<>|]/g,'-')||'Comic')+(panels.length===1?' - '+PANEL_NAMES[panels[0]]:' - All panels')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);feedback(true)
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
 if(isDrawerTarget(e)||workspaceMode==='comics'){const c=comicTargetCard(e)?._comicTarget;return c?.kind==='section'?{kind:'panel',projectId:c.projectId,panel:c.panel}:{kind:'library'}}
 if(workspaceMode==='comic'){
  const c=comicTargetCard(e)?._comicTarget;
  return {kind:'panel',projectId:activeComicId,panel:comicPanel,afterId:c?.pageId||null}
 }
 return null
}
window.addEventListener('dragover',e=>{
 if(!hasImages(e))return;e.preventDefault();if(!canEdit())return;
 if(confirm.open||comicEditor.open||categoryDialog.open||reorderSession){e.dataTransfer.dropEffect='none';clearDragHighlight();return}
 if(editor.open){e.dataTransfer.dropEffect=draggedImage?'none':'copy';clearDragHighlight();q('editorImages').classList.add('editor-dragging');return}
 if(isDrawerTarget(e)){clearDragHighlight();drawer.classList.add('comic-dragging');e.dataTransfer.dropEffect=draggedImage?'none':'copy';return}
 if(workspaceMode!=='vault'){
  const card=comicTargetCard(e);clearDragHighlight();if(card){dropHighlight=card;card.classList.add('drop-target')}else document.body.classList.add('dragging-background');
  e.dataTransfer.dropEffect=draggedImage?'none':'copy';return
 }
 const card=targetCard(e);
 if(card&&draggedImage&&pathKey(card._dropTarget.path)===draggedImage.key){e.dataTransfer.dropEffect='none';clearDragHighlight();return}
 e.dataTransfer.dropEffect=draggedImage?'move':'copy';
 if(card!==dropHighlight){clearDragHighlight();dropHighlight=card;if(card)card.classList.add('drop-target')}
 document.body.classList.toggle('dragging-background',!card)
});
window.addEventListener('dragleave',e=>{if(e.relatedTarget==null&&(e.clientX<=0||e.clientY<=0||e.clientX>=innerWidth||e.clientY>=innerHeight))clearDragHighlight()});
window.addEventListener('drop',e=>{
 if(!hasImages(e))return;e.preventDefault();if(!canEdit())return;const card=targetCard(e),source=draggedImage,comicTarget=comicDropTarget(e);draggedImage=null;clearDragHighlight();
 if(confirm.open||comicEditor.open||categoryDialog.open||reorderSession)return;
 const files=Array.from(e.dataTransfer.files||[]);
 if(editor.open){if(!source)addImages(files,{kind:'editor'});return}
 if(source){if(!comicTarget)moveVaultImage(source,card?card._dropTarget:{kind:'background',path:[...activePath]});return}
 if(comicTarget){requestComicImport(files,comicTarget);return}
 const pdfs=files.filter(isPdf),images=files.filter(file=>!isPdf(file));
 if(images.length)addImages(images,card?card._dropTarget:{kind:'background',path:[...activePath]});
 if(pdfs.length)requestComicImport(pdfs,{kind:'library'})
});
window.addEventListener('dragend',()=>{draggedImage=null;clearDragHighlight()});
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(reorderSession){e.preventDefault();abortReorder();return}
 if(nativeSort||panelDrag){e.preventDefault();clearNativeSort();if(panelDrag){panelDrag.tab.classList.remove('panel-dragging');panelDrag=null}clearInsertionMarker();return}
 if(editor.open||comicEditor.open||categoryDialog.open||confirm.open)return;
 if(sidebarOpen){setSidebar(false);return}
 if(workspaceMode==='vault'&&activePath.length)closeSheet();
 else if(workspaceMode==='comic'){if(comicPageId){comicPageId=null;render()}else goComicLibrary()}
});
for(const [id,name] of Object.entries({titleIcon:'title',bodyIcon:'body',cancelEditor:'x',saveEditor:'check',comicTitleIcon:'title',comicTextIcon:'body',cancelComicEditor:'x',saveComicEditor:'check',confirmSymbol:'trash',cancelDelete:'x',confirmDelete:'check'}))q(id).innerHTML=icon(name);
// Notes are independent for each section; a synchronous journal
// protects the latest keystrokes until the IndexedDB transaction completes.
const noteDrafts=new Map(),noteTimers=new Map();
let readerCleanup=null,minimapRefresh=null,readerPositions={},viewTimer=0;
const noteKey=(id,panel)=>JSON.stringify([id,panel]);
function noteUpdate(projectId,panel,value){
 if(!canEdit())return;
 const key=noteKey(projectId,panel),entry={projectId,panel,value,updatedAt:Date.now()};noteDrafts.set(key,entry);
 clearTimeout(noteTimers.get(key));noteTimers.set(key,setTimeout(()=>saveNoteEntry(key),180));setCloudStatus('saving')
}
function saveNoteEntry(key){
 clearTimeout(noteTimers.get(key));noteTimers.delete(key);const entry=noteDrafts.get(key);if(!entry)return Promise.resolve();
 return queue(async()=>{
  if(!projectById(entry.projectId)||noteDrafts.get(key)!==entry)return;
  await updateComic(entry.projectId,p=>({...p,notes:{...p.notes,[entry.panel]:entry.value}}));
  // updateComic retains the new note in memory even when the cloud write fails; automatic retries include it.
  if(noteDrafts.get(key)===entry)noteDrafts.delete(key)
 }).catch(error=>{console.warn(error);setCloudStatus('unsaved','Not saved')})
}
async function flushAllNotes(){await Promise.all([...noteDrafts.keys()].map(saveNoteEntry))}
function makeNotesPanel(p,panel){
 const aside=create('aside','notes-panel');aside.setAttribute('aria-label',PANEL_NAMES[panel]+' notes');
 const heading=create('div','notes-heading');heading.append(document.createTextNode('Notes'));
 const copy=makeButton('copy','Copy notes','circle small',()=>copyText(field.value));heading.append(copy);
 const field=create('textarea','notes-field');field.placeholder='Notes…';field.setAttribute('aria-label',PANEL_NAMES[panel]+' notes');
 field.value=noteDrafts.get(noteKey(p.id,panel))?.value??p.notes?.[panel]??'';field.readOnly=!canEdit();
 field.addEventListener('input',()=>noteUpdate(p.id,panel,field.value));
 field.addEventListener('blur',()=>{const key=noteKey(p.id,panel);if(noteDrafts.has(key))saveNoteEntry(key)});
 aside.append(heading,field);return aside
}
function getViewState(){
 return {workspaceMode,activePath:[...activePath],activeComicId,comicPanel,comicEditMode,comicPageId,readerPositions:{...readerPositions}}
}
function applyViewState(state){
 if(!state||typeof state!=='object')return;
 if(Array.isArray(state.activePath))activePath=state.activePath.filter(x=>typeof x==='string');
 if(state.workspaceMode==='comic'&&sharedComic()){
  workspaceMode='comic';activeComicId=sharedComic().id;comicPanel=PANELS.includes(state.comicPanel)?state.comicPanel:'original';comicEditMode=!!state.comicEditMode;
  comicPageId=state.comicPageId||null
 }else if(state.workspaceMode==='comics'){workspaceMode='comics';activeComicId=null}
 else{workspaceMode='vault'}
 readerPositions=state.readerPositions&&typeof state.readerPositions==='object'?state.readerPositions:{};
 const p=sharedComic();if(p)for(const id of p.legacyComicIds||[])if(id!==p.id)for(const key of PANELS)for(const mode of [':edit',':read']){
  const current=noteKey(p.id,key)+mode,prior=noteKey(id,key)+mode;
  if(!Number.isFinite(readerPositions[current])&&Number.isFinite(readerPositions[prior]))readerPositions[current]=readerPositions[prior]
 }
}
function saveViewState(){clearTimeout(viewTimer)}
function scheduleViewSave(){clearTimeout(viewTimer);viewTimer=setTimeout(saveViewState,150)}
function miniPreview(page){
 const visual=create('div','minimap-page');
 if(page.preview||page.image){const image=create('img');durableImageSource(image,page.preview||page.image);image.alt='';image.draggable=false;visual.append(image)}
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
  const rect=workspace.getBoundingClientRect(),available=Math.max(300,window.innerHeight-rect.top-18);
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
 window.addEventListener('resize',fit);
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(schedule);observer.observe(scroll);observer.observe(content)}
 content.addEventListener('load',schedule,true);
 minimapRefresh=schedule;readerCleanup=()=>{disposed=true;if(minimapRefresh===schedule)minimapRefresh=null;observer?.disconnect();if(raf)cancelAnimationFrame(raf);window.removeEventListener('resize',fit);scroll.removeEventListener('scroll',onScroll);content.removeEventListener('load',schedule,true)};
 requestAnimationFrame(fit)
}
function renderReadingWorkspace(p,pages,focusId=null){
 const workspace=create('div','reading-workspace');
 workspace.append(makeNotesPanel(p,comicPanel));
 const scroll=create('section','reader-scroll'),content=create('div','reader-column');
 scroll.setAttribute('aria-label','Document reader');scroll.tabIndex=0;
 if(pages.length){for(const page of pages)content.append(renderPageBody(page,!!focusId))}
 else{const empty=create('div','reader-empty');empty.append(makeButton('upload','Add PDF or images','circle large',()=>pickComic({kind:'panel',projectId:p.id,panel:comicPanel})));content.append(empty)}
 scroll.append(content);workspace.append(scroll);app.append(workspace);
 mountMinimap(workspace,scroll,content,pages,p,comicPanel,focusId)
}
function renderEditingWorkspace(p,grid,pages){
 const workspace=create('div','reading-workspace edit-reading');
 workspace.append(makeNotesPanel(p,comicPanel));
 const scroll=create('section','reader-scroll');scroll.append(grid);workspace.append(scroll);app.append(workspace);
 mountMinimap(workspace,scroll,grid,pages,p,comicPanel,null,true)
}
window.addEventListener('pagehide',()=>{saveViewState();if(canEdit())flushAllNotes()});
document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='hidden'){saveViewState();if(canEdit())flushAllNotes()}});
ready=Promise.resolve();applyAccess();void restoreStoredAccess();
