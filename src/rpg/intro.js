import {imageFor} from '../render/assets.js';
import {playNovel} from '../ui/novel.js';

import {SAVE_KEYS} from '../core/save.js';
import {currentLetter,bread} from './bookmark.js';
import {episode} from './episodes.js';
import {fieldStory,openingLines} from './field-story.js';
import {fieldBook} from './letter.js';

function scenery(number){
 if(number===1)return 'expedition/salon';
 if([11,12].includes(number))return 'guides/world-v2';
 if([2,3,49].includes(number))return 'backgrounds/crafting';
 if([4,8].includes(number))return 'expedition/duel';
 if([5,6,7,35,36].includes(number))return 'guides/tutorial-farm';
 if([9,10,14,24,25,26,29,30,31,32,34].includes(number))return 'guides/tutorial-trail';
 if([33,37,45,50,51].includes(number))return 'backgrounds/atelier_lit';
 if([43,42,40].includes(number))return 'guides/tutorial-branches';
 if([20,21,22,27,28,47,48].includes(number))return 'guides/music-v2';
}
export function encounterIntro(mode,onRead,career,battle){
 if(!fieldStory(mode))return;
 const {title,number}=episode(mode),scene=scenery(number);
 let cafe;
 if(mode==='road06')try{cafe=JSON.parse(localStorage.getItem(SAVE_KEYS.dev))}catch{}
 const beats=openingLines(mode,career,currentLetter(localStorage),cafe,battle);
 const lab=document.getElementById('lab');lab.inert=true;
 const done=()=>{lab.inert=false;document.getElementById('board').focus({preventScroll:true});onRead?.()};
 playNovel(beats,{duo:true,book:fieldBook(title),onEnd:done,onCancel:done});
 const bg=document.querySelector('#novel .nv-bg');
 if(scene){
  const src=number===1?'art/salon/avenue.png':scene==='guides/world-v2'?'art/routes/region0.webp':scene==='guides/tutorial-branches'?'art/routes/region3.webp':'assets/illustrated/'+scene+'.webp';
  bg.style.background='url("'+src+'") center/cover';
  bg.querySelectorAll('.nv-bg-layer').forEach(el=>el.hidden=true);
 }
 if(mode==='eclipse'){
  const eye=document.createElement('i');
  eye.className='black-moon';
  eye.style.top='max(19vh,148px)';
  eye.style.backgroundImage='url("'+imageFor('enemies/heukwol_fragment')?.src+'")';
  document.querySelector('#novel .nv-bg').after(eye);
 }
 if(mode==='garden'){
  const scene=document.createElement('div');
  scene.className='cafe-props';
  for(const [key,cls] of [['enemies/blue_rabbit','ink'],['enemies/blue_rabbit','bat']]){
   const src=imageFor(key)?.src;if(!src)continue;
   const el=document.createElement('i');el.className=cls;if(cls==='ink')el.innerHTML=bread;el.style.backgroundImage='url("'+src+'")';scene.append(el);
  }
  document.querySelector('#novel .nv-bg').after(scene);
 }
}
