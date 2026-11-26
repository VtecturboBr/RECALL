//! A single bounded, read-only WAL snapshot for cards, edges and live references.
use std::{collections::HashMap, future::Future, path::Path,
    sync::{Arc, Mutex, atomic::{AtomicBool, Ordering}}, time::Duration};
use serde::Serialize;
use sqlx::{Connection, SqliteConnection, sqlite::SqliteConnectOptions};
use crate::{whiteboard::{self, BoardPage, BoardConnection}, board_references::{self, BoardReference}};

pub const READ_TIMEOUT: Duration = Duration::from_secs(45);
const CANCELLED: &str = "Carregamento do Quadro cancelado.";

#[derive(Default)]
pub struct SnapshotRequests {
    active: Mutex<HashMap<String, Arc<AtomicBool>>>,
}
pub struct SnapshotLease<'a> {
    registry: &'a SnapshotRequests,
    token: String,
    cancelled: Arc<AtomicBool>,
}
impl SnapshotRequests {
    pub fn start(&self, token: &str) -> Result<SnapshotLease<'_>, String> {
        if uuid::Uuid::parse_str(token).is_err() { return Err("Identificador de leitura inválido.".into()); }
        let mut active = self.active.lock().map_err(|_| "Registro de leituras indisponível.".to_string())?;
        if active.len() >= 4 || active.contains_key(token) {
            return Err("Há outras leituras do Quadro em andamento. Tente novamente.".into());
        }
        let cancelled = Arc::new(AtomicBool::new(false));
        active.insert(token.to_owned(), cancelled.clone());
        Ok(SnapshotLease { registry: self, token: token.to_owned(), cancelled })
    }
    pub fn cancel(&self, token: &str) {
        if let Ok(active) = self.active.lock() {
            if let Some(flag) = active.get(token) { flag.store(true, Ordering::Relaxed); }
        }
    }
}
impl SnapshotLease<'_> {
    pub fn is_cancelled(&self) -> bool { self.cancelled.load(Ordering::Relaxed) }
}
impl Drop for SnapshotLease<'_> {
    fn drop(&mut self) {
        if let Ok(mut active) = self.registry.active.lock() { active.remove(&self.token); }
    }
}

#[derive(Debug, Serialize)]
pub struct BoardSnapshotMeta {
    pub board_id: String,
    pub card_count: usize,
    pub connections: Vec<BoardConnection>,
    pub references: Vec<BoardReference>,
}

pub async fn read_snapshot<F, Fut, C>(
    path: &Path, board_id: &str, limit: i64, mut emit: F, cancelled: C,
) -> Result<BoardSnapshotMeta, String>
where F: FnMut(BoardPage) -> Fut, Fut: Future<Output = Result<(), String>>,
      C: Fn() -> bool
{
    if !(1..=whiteboard::MAX_BOARD_PAGE_SIZE).contains(&limit) {
        return Err("Tamanho de lote inválido.".into());
    }
    if cancelled() { return Err(CANCELLED.into()); }
    // Do not borrow the application's single writer-pool connection.
    // WAL permits concurrent writers while the read transaction pins a snapshot.
    let options = SqliteConnectOptions::new().filename(path)
        .read_only(true).busy_timeout(Duration::from_secs(5));
    let mut conn = SqliteConnection::connect_with(&options).await.map_err(|e| e.to_string())?;
    let mut tx = conn.begin().await.map_err(|e| e.to_string())?;
    let exists: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM whiteboards WHERE id=?")
        .bind(board_id).fetch_one(&mut *tx).await.map_err(|e| e.to_string())?;
    if exists != 1 { return Err("Quadro não encontrado.".into()); }
    let connections = whiteboard::list_connections_on(&mut *tx, board_id).await.map_err(|e| e.to_string())?;
    let references = board_references::list_references_on(&mut *tx, board_id).await.map_err(|e| e.to_string())?;
    let mut cursor = None;
    let mut card_count = 0usize;
    loop {
        if cancelled() { return Err(CANCELLED.into()); }
        let page = whiteboard::list_page_on(&mut *tx, board_id, cursor, limit).await?;
        card_count += page.items.len();
        let next = page.next_cursor.clone();
        let last = next.is_none();
        if cancelled() { return Err(CANCELLED.into()); }
        emit(page).await?;
        if last { break; }
        cursor = next;
    }
    if cancelled() { return Err(CANCELLED.into()); }
    tx.commit().await.map_err(|e| e.to_string())?;
    Ok(BoardSnapshotMeta { board_id: board_id.to_owned(), card_count, connections, references })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{db, whiteboard};
    #[test]
    fn cancellation_is_scoped_and_releases_slot() {
        let registry = SnapshotRequests::default();
        let id = uuid::Uuid::new_v4().to_string();
        let other_id = uuid::Uuid::new_v4().to_string();
        let lease = registry.start(&id).unwrap();
        let other = registry.start(&other_id).unwrap();
        assert!(registry.start(&id).is_err());
        registry.cancel(&id);
        assert!(lease.is_cancelled());
        assert!(!other.is_cancelled());
        drop(lease);
        assert!(!registry.start(&id).unwrap().is_cancelled());
    }

    #[tokio::test]
    async fn snapshot_survives_concurrent_card_and_edge_writes() {
        let folder = std::env::temp_dir().join(format!("recall-snapshot-{}",uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&folder).unwrap();
        let path = folder.join("memoria.sqlite");
        let pool = db::connect(&path).await.unwrap();
        let a = whiteboard::create(&pool,"default","note",0.0,0.0,"A",None).await.unwrap();
        let b = whiteboard::create(&pool,"default","note",50.0,0.0,"B",None).await.unwrap();
        let edge = whiteboard::connect_items(&pool,"default",&a.id,&b.id).await.unwrap();
        let mut all = Vec::new();
        let mut first = true;
        let meta = read_snapshot(&path,"default",1,|page| {
            all.extend(page.items);
            let write_now = std::mem::replace(&mut first,false);
            let pool = pool.clone();
            let a = a.clone();
            let edge = edge.clone();
            async move {
                if write_now {
                    whiteboard::update(&pool,&a.id,30.0,40.0,280.0,210.0,"Alterado",a.revision).await?.ok_or("CAS inesperado")?;
                    whiteboard::disconnect_items(&pool,&edge.id,"default").await.map_err(|e|e.to_string())?;
                    whiteboard::create(&pool,"default","note",0.0,0.0,"Novo",None).await?;
                }
                Ok(())
            }
        },||false).await.unwrap();
        assert_eq!(meta.card_count,2);
        assert_eq!(all.len(),2);
        assert_eq!(all.iter().find(|x|x.id==a.id).unwrap().content,"A");
        assert_eq!(meta.connections.len(),1);
        assert_eq!(whiteboard::list_connections(&pool,"default").await.unwrap().len(),0);
        assert_eq!(whiteboard::read_stamp(&pool,"default").await.unwrap().card_count,3);
        let stop = AtomicBool::new(false);
        let result = read_snapshot(&path,"default",1,|_| {
            stop.store(true,Ordering::Relaxed);
            std::future::ready(Ok(()))
        },||stop.load(Ordering::Relaxed)).await;
        assert!(result.is_err());
        pool.close().await;
        let _ = std::fs::remove_dir_all(folder);
    }
}
