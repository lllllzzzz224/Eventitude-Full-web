const db = require('../../database');

exports.create = ({ first_name, last_name, email, passwordHash, salt }) =>
  new Promise((resolve, reject) => {
    const sql = `INSERT INTO users (first_name,last_name,email,password,salt,session_token)
                 VALUES (?,?,?,?,?,NULL)`;
    db.run(sql, [first_name, last_name, email, passwordHash, salt], function (err) {
      if (err) return reject(err);
      resolve(this.lastID);
    });
  });

exports.findByEmail = (email) =>
  new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE email=?', [email], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });

exports.findBySessionToken = (token) =>
  new Promise((resolve, reject) => {
    db.get(
      'SELECT user_id, first_name, last_name, email FROM users WHERE session_token=?',
      [token],
      (err, row) => (err ? reject(err) : resolve(row || null))
    );
  });

exports.setSessionToken = (user_id, token) =>
  new Promise((resolve, reject) => {
    db.run('UPDATE users SET session_token=? WHERE user_id=?', [token, user_id], (err) =>
      err ? reject(err) : resolve()
    );
  });

exports.clearSessionToken = (user_id) =>
  new Promise((resolve, reject) => {
    db.run('UPDATE users SET session_token=NULL WHERE user_id=?', [user_id], (err) =>
      err ? reject(err) : resolve()
    );
  });
