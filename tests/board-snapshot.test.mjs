import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoardSnapshotCollector } from '../src/lib/boardPaging.ts';
const card=(id,board_id='b',created_at=1)=>({id,board_id,created_at,kind:'note',x:0,y:0,width:280,height:210,content:id,revision:0,updated_at:1});
const cursor=(id)=>({id,created_at:1});
const meta=(count,connections=[],references=[])=>({board_id:'b',card_count:count,connections,references});
test('snapshot stages pages and only publishes after terminal page and validated metadata',()=>{
  const c=new BoardSnapshotCollector('b');
  c.accept({items:[card('a')],next_cursor:cursor('a')});
  assert.throws(()=>c.finish(meta(1)),/incompleta/);
  c.accept({items:[card('b')],next_cursor:null});
  assert.equal(c.count,2);
  assert.throws(()=>c.finish(meta(1)),/incompleta/);
  const edge={id:'e',board_id:'b',from_id:'a',to_id:'b',created_at:1};
  assert.deepEqual(c.finish(meta(2,[edge])).items.map(x=>x.id),['a','b']);
  assert.throws(()=>c.accept({items:[],next_cursor:null}),/fim/);
});
test('cross-board, duplicate and dangling rows fail closed',()=>{
  const c=new BoardSnapshotCollector('b');
  assert.throws(()=>c.accept({items:[card('a','other')],next_cursor:null}),/outro quadro/);
  const d=new BoardSnapshotCollector('b');
  d.accept({items:[card('a')],next_cursor:cursor('a')});
  assert.throws(()=>d.accept({items:[card('a','b',2)],next_cursor:null}),/duplicado/);
  const e=new BoardSnapshotCollector('b');
  e.accept({items:[card('a'),card('b')],next_cursor:null});
  assert.throws(()=>e.finish(meta(2,[{id:'edge',board_id:'b',from_id:'a',to_id:'missing'}])),/Conexão/);
  assert.throws(()=>e.finish(meta(2,[],[{item_id:'missing'}])),/Referência/);
});
test('empty board is a complete valid snapshot',()=>{
  const c=new BoardSnapshotCollector('b');
  c.accept({items:[],next_cursor:null});
  assert.deepEqual(c.finish(meta(0)),{items:[],connections:[],references:[]});
});
