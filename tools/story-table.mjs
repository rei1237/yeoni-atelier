// 현재 대본과 활성화 조건을 같은 순서로 출력한다.
import {writeFile} from 'node:fs/promises';
import {fieldOrder,episode} from '../src/rpg/episodes.js';
import {request,money} from '../src/rpg/requests.js';
import {homeNote,routeNote} from '../src/rpg/homecoming.js';
import {fieldStory,encounterEnding} from '../src/rpg/field-story.js';

const header=`# 창가에서 흑월까지 · 52전 대조표

node tools/story-table.mjs로 갱신한다. 순서대로 처음 도전하고 창가 편지에 답장하는 경우를 기준으로 삼았다. 열의 대사는 첫 반응만 발췌했다. 전투 중 대화는 해당 두 동료가 모두 살아 있고 첫 라운드가 끝나야 나오며, 귀환 문구는 승리한 전장만 원정 기록에 남는다. 지도 직행은 마을 불빛부터 지킨다. 패배 직후는 되감기 가능 여부에 따라 후속 안내가 달라진다.

|전장|의뢰인|사연|첫 사례금|앞서 남은 단서|지킬 것|전투 중|승리|패배|다음 사건|카페에 돌아와서|
|---|---|---|---|---|---|---|---|---|---|---|
`;
const wins={};
const rows=fieldOrder.map((id,i)=>{
 const e=episode(id),story=fieldStory(id);
 const end=r=>encounterEnding(id,r,{wins},'',{part:i?'done':'journey',paid:true}).split('　').at(-1).replace('<br>','');
 const row=[e.number+' '+e.title,request(id).client,request(id).reason,money(request(id).gold),routeNote(id,wins)||'창가에 남은 편지와 사라진 내일',e.summary,story.action[0].text,end('win'),end('wiped'),episode(fieldOrder[i+1])?.title||'창가의 아침',homeNote(id)];
 wins[id]=1;return '|'+row.join('|')+'|';
});
await writeFile(new URL('../docs/rpg/road52.md',import.meta.url),header+rows.join('\n')+'\n');
