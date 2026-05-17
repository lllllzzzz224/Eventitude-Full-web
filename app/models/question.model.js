const db = require('../../database');

exports.create = ({ question, asked_by, event_id }) =>
  new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO questions (question, asked_by, event_id, votes) VALUES (?,?,?,0)',
      [question, asked_by, event_id],
      function (err) {
        if (err) return reject(err);
        resolve(this.lastID);
      }
    );
  });

exports.getById = (id) =>
  new Promise((resolve, reject) => {
    db.get('SELECT * FROM questions WHERE question_id=?', [id], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });

exports.deleteById = (id) =>
  new Promise((resolve, reject) => {
    db.run('DELETE FROM questions WHERE question_id=?', [id], (err) => (err ? reject(err) : resolve()));
  });

exports.getEventCreatorIdForQuestion = (qid) =>
  new Promise((resolve, reject) => {
    const sql = 'SELECT e.creator_id FROM questions q JOIN events e ON e.event_id=q.event_id WHERE q.question_id=?';
    db.get(sql, [qid], (err, row) => (err ? reject(err) : resolve(row ? row.creator_id : null)));
  });

exports.hasUserVoted = (qid, uid) =>
  new Promise((resolve, reject) => {
    db.get('SELECT 1 FROM votes WHERE question_id=? AND voter_id=?', [qid, uid], (err, row) =>
      err ? reject(err) : resolve(!!row)
    );
  });

exports.recordVote = (qid, uid, delta) =>
  new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('UPDATE questions SET votes = votes + ? WHERE question_id=?', [delta, qid], (e1) => {
        if (e1) return reject(e1);
        db.run('INSERT INTO votes (question_id, voter_id) VALUES (?,?)', [qid, uid], (e2) =>
          e2 ? reject(e2) : resolve()
        );
      });
    });
  });
