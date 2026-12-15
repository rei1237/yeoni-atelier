import {btn} from './dom.js';
import {pxBtn} from './title-button.js';
import {LOCAL_GAMES,isLocalHost} from '../game/local-room.js';
export const localRoomLinks=(host=globalThis.location?.hostname)=>isLocalHost(host)?`<h3>로컬 아틀리에 체험</h3><p class="small">각 체험은 따로 저장돼요. 준비된 진행 상태에서 시작하며, 같은 항목을 다시 열면 이어할 수 있어요.</p><div class="game-room-links">${LOCAL_GAMES.map(g=>`<a href="?dev=1&room=${g.id}" target="_blank" rel="noopener noreferrer"><b>${g.name}</b><span>${g.hint}</span></a>`).join('')}</div>`:'';
export const MINI_GAMES=Object.freeze([{image:'killer',name:'꽃돼지 청토끼 슬레이어!',url:'https://killerflowerpig.vercel.app/'},{image:'flying',name:'날아라 꽃돼지!',url:'https://flyingflowerpig.vercel.app/'}]);
export const gameRoomLinks=()=>`<div class="game-room-links">${MINI_GAMES.map(g=>`<a href="${g.url}" target="_blank" rel="noopener noreferrer"><img src="assets/ui/game-${g.image}.webp" alt="" width="480" height="270">${g.name}<span>새 창에서 시작 ↗</span></a>`).join('')}</div>`;
export const gameRoomArt=()=>'<img class="game-room-art" src="assets/ui/game-room.webp" alt="달빛 카페에서 함께 컨트롤러를 들고 게임하는 연이와 네오" width="640" height="360">';
export const titleGameRoom=()=>pxBtn('game.room','px-room px-wide','pad','연이와 네오의 게임방','out');
export const gameRoomSheet=(closeAction='sheet.close')=>`<h2>연이와 네오의 게임방${btn({action:closeAction,cls:'close ghost',label:'✕',title:'닫기'})}</h2>${gameRoomArt()}<p>연이: 오늘은 내가 먼저 골라도 돼?<br>네오: 좋아. 이번 판은 끝까지 같이하자.</p>${localRoomLinks()}${gameRoomLinks()}<p class="small">게임은 새 창에서 열려요. 카페로 돌아오려면 이 창을 선택해 주세요.</p>`;
