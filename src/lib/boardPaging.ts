import type { BoardPageCursor, BoardItem, BoardConnection, BoardReference } from './types';

/** Validate every partial IPC payload before mixing its data with a board. */
export interface KeyedBoardRow { id: string; created_at: number }
export interface KeyedBoardPage<T extends KeyedBoardRow> {
  items: readonly T[];
  next_cursor: BoardPageCursor | null;
}
export const BOARD_PAGE_BATCH_SIZE = 120;

export function compareBoardCursor(a:BoardPageCursor,b:BoardPageCursor):number {
  if(a.created_at!==b.created_at)return a.created_at<b.created_at?-1:1;
  return a.id===b.id?0:(a.id<b.id?-1:1);
}

export function validateBoardPage<T extends KeyedBoardRow>(
  page:KeyedBoardPage<T>,
  previousCursor:BoardPageCursor|null,
  batchSize=BOARD_PAGE_BATCH_SIZE
):void {
  if(!page || !Array.isArray(page.items)
      || page.items.length>batchSize || !Number.isSafeInteger(batchSize)
      || batchSize<1 || batchSize>200) {
    throw new Error('O Quadro recebeu um lote de tamanho inválido.');
  }
  if(page.next_cursor && page.items.length===0) {
    throw new Error('A paginação do Quadro não avançou.');
  }
  let last=previousCursor;
  for(const item of page.items) {
    if(typeof item.id!=='string' || !item.id
        || !Number.isSafeInteger(item.created_at)
        || item.created_at<0) {
      throw new Error('Um cartão retornou um cursor inválido.');
    }
    const cursor={id:item.id,created_at:item.created_at};
    if(last && compareBoardCursor(last,cursor)>=0) {
      throw new Error('A paginação retornou cartões repetidos ou fora de ordem.');
    }
    last=cursor;
  }
  if(page.next_cursor && (!last ||
       compareBoardCursor(last,page.next_cursor)!==0)) {
    throw new Error('O próximo cursor não corresponde ao último cartão.');
  }
}

/** Preserve source order; no sort or mutation of the original rows. */
export function mergeBoardPage<T extends KeyedBoardRow>(
  accumulator: T[],
  page:KeyedBoardPage<T>,
  previousCursor:BoardPageCursor|null,
  batchSize=BOARD_PAGE_BATCH_SIZE
):BoardPageCursor|null {
  validateBoardPage(page,previousCursor,batchSize);
  accumulator.push(...page.items);
  return page.next_cursor;
}

export interface BoardSnapshotMeta {
  board_id: string;
  card_count: number;
  connections: BoardConnection[];
  references: BoardReference[];
}
export interface BoardSnapshot {
  items: BoardItem[];
  connections: BoardConnection[];
  references: BoardReference[];
}
/** Staging is non-reactive. Nothing is published until every row is validated. */
export class BoardSnapshotCollector {
  private rows: BoardItem[] = [];
  private cursor: BoardPageCursor | null = null;
  private complete = false;
  private ids = new Set<string>();
  private readonly boardId: string;

  constructor(boardId: string) {
    this.boardId = boardId;
  }
  get count() { return this.rows.length; }
  get finished() { return this.complete; }
  accept(page: KeyedBoardPage<BoardItem>) {
    if (this.complete) throw new Error('Lote recebido após o fim da leitura.');
    validateBoardPage(page,this.cursor);
    for(const item of page.items) {
      if(item.board_id!==this.boardId || this.ids.has(item.id)) {
        throw new Error('O Quadro recebeu um cartão duplicado ou de outro quadro.');
      }
      this.ids.add(item.id);
    }
    this.cursor=mergeBoardPage(this.rows,page,this.cursor);
    this.complete=this.cursor===null;
  }
  finish(meta: BoardSnapshotMeta): BoardSnapshot {
    if(!this.complete || meta.board_id!==this.boardId ||
      !Number.isSafeInteger(meta.card_count) || meta.card_count!==this.rows.length ||
      !Array.isArray(meta.connections) || !Array.isArray(meta.references)) {
      throw new Error('A leitura transacional do Quadro está incompleta.');
    }
    const edges = new Set<string>();
    for(const edge of meta.connections) {
      if(!edge.id || edges.has(edge.id) || edge.board_id!==this.boardId ||
        edge.from_id===edge.to_id || !this.ids.has(edge.from_id) || !this.ids.has(edge.to_id)) {
        throw new Error('Conexão inconsistente no snapshot do Quadro.');
      }
      edges.add(edge.id);
    }
    const refs = new Set<string>();
    for(const ref of meta.references) {
      if(refs.has(ref.item_id) || !this.ids.has(ref.item_id)) {
        throw new Error('Referência inconsistente no snapshot do Quadro.');
      }
      refs.add(ref.item_id);
    }
    return {items:this.rows,connections:meta.connections,references:meta.references};
  }
}
