import { Channel, invoke } from '@tauri-apps/api/core';
import { BOARD_PAGE_BATCH_SIZE, BoardSnapshotCollector, type BoardSnapshot, type BoardSnapshotMeta } from './boardPaging';
import type { BoardItemsPage } from './types';

/** Tauri can resolve the command before its last channel message is delivered.
 * Require both signals; abort, malformed pages and missing delivery fail closed. */
export async function loadBoardSnapshot(
  boardId: string, signal: AbortSignal, onProgress: (count: number) => void
): Promise<BoardSnapshot> {
  if(signal.aborted) throw new Error('Carregamento cancelado.');
  const requestId=crypto.randomUUID();
  const collector=new BoardSnapshotCollector(boardId);
  const channel=new Channel<BoardItemsPage>();
  let resolveStream!: () => void;
  let rejectStream!: (reason: unknown) => void;
  const streamDone=new Promise<void>((resolve,reject)=>{resolveStream=resolve;rejectStream=reject;});
  const cancel=()=>{void invoke('cancel_board_snapshot',{requestId}).catch(()=>{});};
  const abort=()=>{cancel();rejectStream(new Error('Carregamento cancelado.'));};
  let closed=false;
  let fault: unknown;
  channel.onmessage=(page)=>{
    if(closed || signal.aborted || fault) return;
    try {
      collector.accept(page);
      onProgress(collector.count);
      if(collector.finished) resolveStream();
    } catch(error) {
      fault=error;
      rejectStream(error);
      cancel();
    }
  };
  const timeout=setTimeout(()=>{
    fault=new Error('A leitura do Quadro não terminou no tempo esperado.');
    rejectStream(fault);
    cancel();
  },50000);
  signal.addEventListener('abort',abort,{once:true});
  try {
    const command=invoke<BoardSnapshotMeta>('read_board_snapshot',{
      boardId,requestId,limit:BOARD_PAGE_BATCH_SIZE,onPage:channel
    });
    const [meta]=await Promise.all([command,streamDone]);
    if(signal.aborted) throw new Error('Carregamento cancelado.');
    if(fault) throw fault;
    return collector.finish(meta);
  } finally {
    closed=true;
    channel.onmessage=()=>{};
    clearTimeout(timeout);
    signal.removeEventListener('abort',abort);
    cancel();
  }
}
