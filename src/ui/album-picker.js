import {albums,albumTracks} from '../data/album.js';
import {QUARTET_TRACK} from '../data/quartet.js';
import {esc} from './dom.js';

const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,'');
export function songList(selected,query='',filter=-1){
 const search=normalize(query);
 const songs=[...albumTracks,QUARTET_TRACK].filter(t=>(filter<0||t.album===filter)&&normalize(t.name).includes(search));
 return songs.map(t=>{
  const n=t.catalogId?.slice(-2);
  return '<button type="button" data-song="'+t.id+'" aria-pressed="'+(t.id===selected)+'" style="--disk:'+['#71eeff','#ffacd1','#c8a7ff','#ffdc8d'][t.album??3]+'">'+
   '<span class="disc" aria-hidden="true">'+(n||'★')+'</span><span><b>'+esc(t.name)+'</b><small>'+(albums[t.album]||'카페 오리지널')+'</small></span>'+
   '<span aria-hidden="true">'+(selected===t.id?'✓':'›')+'</span></button>';
 }).join('')||'<p>일치하는 곡이 없어요. 제목을 짧게 입력해 보세요.</p>';
}
export function openAlbum(host,selected){
 const dialog=document.createElement('dialog');
 dialog.className='album-list';dialog.setAttribute('aria-label','데스티노바 선곡');
 dialog.innerHTML='<header><h3>데스티노바</h3><button type="button" data-dismiss>닫기</button></header>'+
  '<input type="search" autocomplete="off" aria-label="곡 제목 검색" placeholder="곡 제목 검색">'+
  '<nav aria-label="앨범">'+['전체',...albums].map((name,i)=>'<button type="button" data-album="'+(i-1)+'" aria-pressed="'+!i+'">'+name+'</button>').join('')+'</nav>'+
  '<div class="album-songs"></div>';
 host.append(dialog);
 const list=dialog.querySelector('.album-songs'),input=dialog.querySelector('input');
 let filter=-1;
 function render(){list.innerHTML=songList(selected,input.value,filter);list.scrollTop=0}
 dialog.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(btn?.hasAttribute('data-dismiss'))dialog.close();
  if(!btn?.hasAttribute('data-album'))return;
  filter=Number(btn.dataset.album);
  dialog.querySelectorAll('[data-album]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  render();
 });
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 input.addEventListener('input',render);
 render();dialog.showModal();
 if(selected!==QUARTET_TRACK.id)list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'});
}
