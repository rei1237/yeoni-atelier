import test from 'node:test';
import assert from 'node:assert/strict';
import {readingFont,numberFont,titleFont,labelFont} from '../src/render/canvas-font.js';

test('피해, 회복, 콤보 등 숫자만 전용 서체를 쓰고 글자가 섞인 표시는 본문으로 읽는다',()=>{
 for(const v of [0,42,'−3','+12','×132','24,381','9.5%'])assert.equal(labelFont(18,v),numberFont(18));
 for(const v of ['−3 피해','방어','막 18','회피','정예','책 4'])assert.equal(labelFont(18,v),readingFont(18));
 assert.match(numberFont(15),/^700 15px AtelierRound/);
 assert.match(readingFont(14,650),/^650 14px AtelierReading/);
 assert.match(titleFont(28),/^700 28px AtelierMyeong/);
});
