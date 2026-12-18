import {collectionNote} from './collection.js';

// 수금반의 밀랍 인장. 전장·정찰·기록에 같은 문양을 쓴다.
const motifs={
 runner:'M16 24h32v20H16z M16 24l16 13 16-13 M19 42l8-9m18 9-8-9 M18 19h14m-7-5h13',
 porter:'M17 27q0-8 8-8h14q8 0 8 8v17H17z M17 31h12m6 0h12 M25 20v24m14-24v24 M29 29h6v7h-6z',
 guard:'M32 15q7 6 15 6 1 19-15 28-16-9-15-28 8 0 15-6z M32 23l6 8-6 9-6-9z',
 signal:'M16 32l17-6 10-9 4 25-12-6-17 2z M33 26l2 10 M24 38l5 8h6l-5-9 M19 21l5 4m4-10 2 6',
 bat:'M14 24q9 0 14 6l-1-8 5 4 5-4-1 8q5-6 14-6-5 5-2 13-7-3-9 5-4-2-7 4-3-6-7-4-2-8-9-5 3-8-2-13z M29 34l1 1m5-1-1 1',
 lurker:'M19 40l21-21 7-1-1 7-21 21 M17 34l14 14 M23 40l-7 7 M20 23h8m-4-4v8 M39 40h7m-3-3v7',
 clock:'M20 35q4-3 4-10a8 8 0 0 1 16 0q0 7 4 10l3 4H17z M28 44q4 7 8 0 M17 23l-2 6m32-6 2 6 M32 24v6l4 2',
 cheongtokki:'M28 28q-13-17-5-15 4 0 9 15 4-15 9-15 8-2-5 15 9 6 0 11h-8q-9-5 0-11z M21 39h22l3 6H18z M23 49h18',
 seohanbi_tiger:'M21 40q11-23 22 0 2 8-11 4-13 4-11-4z M18 32q-6-9-1-9t4 8z M28 27q-7-10-2-11t4 10z M46 32q6-9 1-9t-4 8z M36 27q7-10 2-11t-4 10z',
 heukwol_fragment:'M33 16a16 16 0 1 0 15 21q-20 6-15-21z M42 18l2 6 5 2-5 2-2 6-2-6-5-2 5-2z'
};
export function seal(raid){
 const motif=motifs[raid];
 if(!motif)return '';
 return `<svg class="claim-seal" aria-hidden="true" viewBox="0 0 64 69">
 <path fill="#96294d" stroke="#efb263" d="M18 46l-4 21 12-6 6 6 6-6 12 6-4-21"/>
 <circle cx="32" cy="33" r="30" fill="#6f2238" stroke="#ffcf77" stroke-width="2"/>
 <circle cx="32" cy="31" r="27" fill="#ac384e" stroke="#ffdf97" stroke-width="3" stroke-dasharray="3 2.65"/>
 <circle cx="32" cy="32" r="23" fill="#631f38" stroke="#ffb468"/>
 <path fill="#9e2e46" d="M11 33a21 21 0 0 1 42-3Q31 24 11 39z"/>
 <path d="${motif}" fill="none" stroke="#ffecae" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
export function claim(s,u){
 const note=collectionNote(s,u);
 return note?'<div class="collector">'+seal(u.raid)+'<span><b>'+note.name+'</b> '+note.line+'</span></div>':'';
}
export function lastClaim(s){
 const row=s.history.findLast(h=>h.events.some(e=>e.kind==='enemy'));
 const e=row?.events.findLast(e=>e.kind==='hit'&&s.units[e.id]?.enemy);
 return e?claim({...s,round:s.round-1},s.units[e.id]):'';
}
