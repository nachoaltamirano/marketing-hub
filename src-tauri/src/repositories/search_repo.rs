//! Búsqueda global sobre el índice FTS5 `search_index`, que mantienen los triggers de las migraciones.

use rusqlite::Connection;

use super::{follow_up_repo, DbResult};
use crate::models::SearchResult;

/// Busca el texto como frase y por prefijo: "propu" encuentra "propuesta".
/// Las comillas se escapan, así cualquier texto es una consulta FTS válida.
pub fn search(conn: &Connection, query: &str) -> DbResult<Vec<SearchResult>> {
    let query = query.trim();
    if query.is_empty() {
        return Ok(Vec::new());
    }
    let fts_query = format!("\"{}\"*", query.replace('"', "\"\""));

    let mut stmt = conn.prepare(
        "SELECT entity_type, entity_id, title FROM search_index
         WHERE search_index MATCH ?1
         ORDER BY rank
         LIMIT 50",
    )?;
    let rows: Vec<(String, String, String)> = stmt
        .query_map([&fts_query], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?
        .collect::<Result<_, _>>()?;

    rows.into_iter()
        .map(|(entity_type, entity_id, title)| {
            let context_id = if entity_type == "follow_up" {
                Some(follow_up_repo::task_id_of(conn, &entity_id)?)
            } else {
                None
            };
            Ok(SearchResult { entity_type, entity_id, title, context_id })
        })
        .collect()
}
