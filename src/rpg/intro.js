import {imageFor} from '../render/assets.js';
import {playNovel} from '../ui/novel.js';

import {episode} from './episodes.js';
import {fieldStory,openingLines} from './field-story.js';
import {fieldBook} from './letter.js';

function scenery(number){
 if([1,11,12].includes(number))return 'guides/world-v2';
 if([2,3,4,49].includes(number))return 'guides/cook';
 if([5,6,7,8,35,36].includes(number))return 'guides/tutorial-farm';
 if([9,10,14,24,34].includes(number))return 'guides/tutorial-trail';
 if([25,26].includes(number))return 'guides/armory';
 if([27,28,37].includes(number))return 'expedition/campfire';
 if([29,30,31,32].includes(number))return 'guides/tutorial-hunt';
 if([33,45,50,51].includes(number))return 'expedition/window';
 if([43,42,40].includes(number))return 'guides/tutorial-branches';
 if([20,21,22,47,48].includes(number))return 'guides/music-v2';
}
export function encounterIntro(mode,onRead,career){
 if(!fieldStory(mode))return;
 const {title,number}=episode(mode),scene=scenery(number);
 const beats=openingLines(mode,career);
 const lab=document.getElementById('lab');lab.inert=true;
 const done=()=>{lab.inert=false;document.getElementById('board').focus({preventScroll:true});onRead?.()};
 playNovel(beats,{duo:true,book:fieldBook(title),onEnd:done,onCancel:done});
 const bg=document.querySelector('#novel .nv-bg');
 if(scene){
  bg.style.background='url("assets/illustrated/'+scene+'.webp") center/cover';
  bg.querySelectorAll('.nv-bg-layer').forEach(el=>el.hidden=true);
 }
 if(mode==='eclipse'){
  const eye=document.createElement('i');
  eye.className='black-moon';
  eye.style.backgroundImage='url("'+imageFor('enemies/heukwol_fragment')?.src+'")';
  document.querySelector('#novel .nv-bg').after(eye);
 }
 if(mode==='garden'){
  const scene=document.createElement('div');
  scene.className='cafe-props';
  for(const [key,cls] of [['enemies/shade_blob','ink'],['enemies/shade_bat','bat']]){
   const src=imageFor(key)?.src;if(!src)continue;
   const el=document.createElement('i');el.className=cls;el.style.backgroundImage='url("'+src+'")';scene.append(el);
  }
  document.querySelector('#novel .nv-bg').after(scene);
 }
}
