import {STAGE_LYRICS} from './stage-lyrics.js';
export const DEFAULT_STAGE_SONG='dest1nova-20';
export function lyricPages(id){
 const text=STAGE_LYRICS[id]?.lyrics||'';let section='가사',lines=[],pages=[];
 const flush=()=>{for(let i=0;i<lines.length;i+=2)pages.push({section,text:lines.slice(i,i+2).join('\n')});lines=[];};
 for(const line of text.split('\n')){if(/^\[.*\]$/.test(line.trim())){flush();section=line.trim().slice(1,-1);}else if(line.trim())lines.push(line.trim());}flush();return pages;
}
export function stageComment(id,phase=0){
 const song=STAGE_LYRICS[id];if(!song)return '함께해 줘서 고마워. 다음 무대에서도 만나자.';
 if(phase===0)return `이번 곡은 ${song.name}. 우리 목소리로 들려줄게.`;
 const page=lyricPages(id).find(p=>/chorus/i.test(p.section))||lyricPages(id)[0];
 if(phase===1)return `“${page?.text.split('\n')[0]||song.name}” 이 한 줄이 너에게도 닿았으면 좋겠어.`;
 return '끝까지 함께해 줘서 고마워. 이 노래가 돌아가는 길에도 남았으면 좋겠어.';
}
