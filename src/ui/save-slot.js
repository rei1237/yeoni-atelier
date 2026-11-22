// 저장 슬롯마다 하나의 탭이 플레이를 소유한다. 탭 종료 시 브라우저가 잠금을 회수한다.
export function createSaveSlot(storage,key,locks) {
  let release=null, pending=null, previous=storage.getItem(key);
  function lastCheckpoint(){
    try{return previous?JSON.parse(previous):null;}catch{return null;}
  }
  async function acquire(){
    if(release)return true;
    if(pending)return pending;
    if(!locks){previous=storage.getItem(key);return true;}
    pending=new Promise(resolve=>{
      locks.request('atelier:'+key,{ifAvailable:true},lock=>{
        if(!lock){resolve(false);return;}
        previous=storage.getItem(key);
        return new Promise(done=>{release=done;resolve(true);});
      }).catch(()=>resolve(false));
    });
    try{return await pending;}finally{pending=null;}
  }
  return {acquire,release(){release?.();release=null;},refresh(){previous=storage.getItem(key);},
    save(state,serialize){
      try{
        if(storage.getItem(key)!==previous)return {ok:false,reason:'다른 탭에서 저장이 바뀌었어요. 새로고침한 뒤 이어가 주세요.',previous:lastCheckpoint()};
        const text=serialize(state);
        storage.setItem(key,text);previous=text;return {ok:true};
      }catch(err){return {ok:false,reason:'저장에 실패했어요. 저장 공간을 확인해 주세요.',previous:lastCheckpoint()};}
    }};
}
