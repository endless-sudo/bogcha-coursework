// Append an audit record: who did what, in which tenant, to which record.
import { query } from './db.js';

export function audit(actorId, kindergartenId, action, recordId) {
  return query(
    'INSERT INTO audit (actor_id, kindergarten_id, action, record_id) VALUES ($1, $2, $3, $4)',
    [actorId, kindergartenId, action, String(recordId)]
  );
}
