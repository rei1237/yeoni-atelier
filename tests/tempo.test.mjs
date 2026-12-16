import test from 'node:test';
import assert from 'node:assert/strict';
import {timingReport} from '../src/ui/rhythm-clock.js';

test('공연 입력의 중앙값은 현재 보정값을 포함하며 산발적인 지연과 표본 부족을 구분한다',()=>{
 assert.equal(timingReport([77,70],0),'');
 assert.match(timingReport([42,41,40,40,42,43,42,-140,40],-10),/보정 \+30 ms/);
 assert.match(timingReport(Array(8).fill(-40),-230),/보정 -240 ms/);
 assert.match(timingReport([-75,100,-50,100,-60,120,-70,110],0),/편차/);
 assert.doesNotMatch(timingReport(Array(9).fill(4),0),/보정/);
});
