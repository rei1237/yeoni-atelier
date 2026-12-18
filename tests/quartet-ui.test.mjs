import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {stageModes,groupPoster,quartetSelector,quartetResult} from '../src/ui/rhythm-quartet.js';
import {members} from '../src/render/quartet-stage.js';
import {QUARTET_TRACK,quartetChart} from '../src/data/quartet.js';
import {replayPerformance} from '../src/game/rhythm.js';
import {createGame} from '../src/game/state.js';
import {milestones} from '../src/ui/outing-book.js';
import {DIFFICULTIES,PERFORMANCE_TRACKS} from '../src/data/rhythm-charts.js';
import {honors} from '../src/game/encore.js';

const button=(action,label)=>'<button data-rhythm="'+action+'">'+label+'</button>';

test('달빛 무대와 데스티노바를 구별하고 원본 멤버 초상과 난이도를 표시한다',()=>{
 assert.match(stageModes(false),/data-rhythm="classic" aria-pressed="true"/);
 assert.match(stageModes(true),/data-rhythm="quartet" aria-pressed="true"/);
 const poster=groupPoster();
 for(const id of QUARTET_TRACK.members){
  const {name,art}=members[id];
  assert.ok(poster.includes(name)&&poster.includes(art));
  assert.ok(existsSync(new URL('../'+art,import.meta.url)));
 }
 for(const difficulty of Object.keys(DIFFICULTIES)){
  const chart=quartetChart(difficulty);
  const select=practice=>quartetSelector({practice,chart,difficulty,duration:'0:52',settings:'',button});
  assert.ok(select(true).includes('data-level="'+difficulty+'" aria-pressed="true"'));
  assert.ok(select(true).includes(chart.notes.length+'노트'));
  assert.match(select(true),/연습 시작/);
  assert.match(select(false),/공연 시작/);
 }
});

test('연습 완주는 수입·최고 기록으로 표시하지 않고 재도전과 마디 연습에 필요한 결과를 보존한다',()=>{
 const chart=quartetChart('normal');
 const result=replayPerformance(chart,[]);
 const html=quartetResult({...result,practice:true,difficulty:'normal'},button);
 assert.match(html,/연습 완주/);
 assert.match(html,/다시 연습/);
 assert.match(html,/최대 0 콤보/);
 assert.doesNotMatch(html,/공연 수입|최고 기록|최고 .*점/);
 assert.ok(result.missedBars.length);
});

test('합류 전 공연 도장의 목표는 유지하고 합류 뒤 4인 무대 세 난이도를 추가한다',()=>{
 const state=createGame();
 const total=()=>milestones(state).find(row=>row[1]==='공연')[4];
 const perSong=Object.keys(DIFFICULTIES).length*honors.length;
 assert.equal(total(),PERFORMANCE_TRACKS.length*perSong);
 for(const id of QUARTET_TRACK.members)state.roster[id]={usableFrom:state.day};
 assert.equal(total(),(PERFORMANCE_TRACKS.length+1)*perSong);
});
