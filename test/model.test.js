import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEdit } from '../scripts/model.js';
const source={items:['A','B'].map(id=>({id,question:'같은 문구'}))};
const edit={itemId:'B',field:'question',before:'같은 문구',after:'새 문구'};
test('지정한 문항의 사본만 변경한다',()=>{
  assert.deepEqual(applyEdit(source,edit).items.map(x=>x.question),['같은 문구','새 문구']);
  assert.equal(source.items[1].question,'같은 문구');
});
test('기존 문구가 다르거나 대상이 모호하면 멈춘다',()=>{
  assert.throws(()=>applyEdit(source,{...edit,before:'이전 문장'}));
  assert.throws(()=>applyEdit({items:[source.items[1],source.items[1]]},edit));
});
