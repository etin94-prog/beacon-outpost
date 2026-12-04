// Full campaign JSON is kept intact. Small legacy localStorage saves remain
// readable, but long campaigns use an atomic IndexedDB transaction.
let database;
function openDatabase(){
 if(!database)database=new Promise((resolve,reject)=>{
  const request=indexedDB.open('fq4-campaign-saves',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('saves');
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();database=undefined;};resolve(db);};
  request.onerror=()=>{database=undefined;reject(request.error);};
  request.onblocked=()=>{database=undefined;reject(Error('다른 게임 창을 닫고 저장을 다시 시도해 주세요.'));};
 });
 return database;
}
export async function writeCampaignSave(key,raw){
 if(typeof key!=='string'||typeof raw!=='string')throw Error('저장 데이터 형식이 올바르지 않습니다.');
 const db=await openDatabase();
 await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(raw,key);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('저장이 중단됐습니다.'));tx.onerror=()=>{};});
 // Remove the old copy only after the new save has committed successfully.
 try{localStorage.removeItem(key);}catch{}
}
export async function readCampaignSave(key){
 const db=await openDatabase();
 const raw=await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readonly'),request=tx.objectStore('saves').get(key);tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error||Error('저장을 읽지 못했습니다.'));tx.onerror=()=>{};});
 return raw===undefined?localStorage.getItem(key):raw;
}
