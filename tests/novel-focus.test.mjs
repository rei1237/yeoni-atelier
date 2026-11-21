import test from 'node:test';
import assert from 'node:assert/strict';
import {focusedPortrait} from '../src/ui/novel.js';
test('대사 화자 한 명의 표정과 의상만 선택하고 내레이션에서는 인물을 숨긴다',()=>{
 const slots={l:'yeoni:smile',c:'luna:cry',r:'luna_sis:tired'};
 assert.equal(focusedPortrait(slots,'luna'),'luna:cry');
 assert.equal(focusedPortrait(slots,'luna_sis'),'luna_sis:tired');
 assert.equal(focusedPortrait(slots,null),null);
 assert.equal(focusedPortrait({c:'neo@host:smile'},'neo'),'neo@host:smile');
 assert.equal(focusedPortrait({c:'museong:normal'},'luna_sis'),'luna_sis:normal');
 assert.equal(focusedPortrait({c:'seohanbi_tiger:shadow'},'seohanbi_tiger'),'seohanbi_tiger:shadow');
});
