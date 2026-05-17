const db = require('../../database');

/** 创建 */
exports.create = (e) =>
  new Promise((resolve, reject) => {
    const sql = `INSERT INTO events (name,description,location,start_date,close_registration,max_attendees,creator_id)
                 VALUES (?,?,?,?,?,?,?)`;
    db.run(
      sql,
      [e.name, e.description, e.location, e.start, e.close_registration, e.max_attendees, e.creator_id],
      function (err) {
        if (err) return reject(err);
        resolve(this.lastID);
      }
    );
  });

/** 读取单个 */
exports.getById = (id) =>
  new Promise((resolve, reject) => {
    db.get('SELECT * FROM events WHERE event_id=?', [id], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });

/** 更新 */
exports.update = (id, merged) =>
  new Promise((resolve, reject) => {
    const sql = `UPDATE events
                 SET name=?, description=?, location=?, start_date=?, close_registration=?, max_attendees=?
                 WHERE event_id=?`;
    db.run(
      sql,
      [merged.name, merged.description, merged.location, merged.start, merged.close_registration, merged.max_attendees, id],
      (err) => (err ? reject(err) : resolve())
    );
  });

/** 归档：close_registration = -1 */
exports.archive = (id) =>
  new Promise((resolve, reject) => {
    db.run('UPDATE events SET close_registration=-1 WHERE event_id=?', [id], (err) =>
      err ? reject(err) : resolve()
    );
  });

/** 统计参会人数（不含作者，因作者不写入 attendees） */
exports.countAttendees = (event_id) =>
  new Promise((resolve, reject) => {
    db.get('SELECT COUNT(*) AS c FROM attendees WHERE event_id=?', [event_id], (err, r) =>
      err ? reject(err) : resolve(r.c)
    );
  });

/** 是否已报名 */
exports.isUserAttending = (event_id, user_id) =>
  new Promise((resolve, reject) => {
    db.get(
      'SELECT 1 FROM attendees WHERE event_id=? AND user_id=?',
      [event_id, user_id],
      (err, row) => (err ? reject(err) : resolve(!!row))
    );
  });

/** 报名 */
exports.addAttendee = (event_id, user_id) =>
  new Promise((resolve, reject) => {
    db.run('INSERT INTO attendees (event_id,user_id) VALUES (?,?)', [event_id, user_id], (err) =>
      err ? reject(err) : resolve()
    );
  });

/** 取消报名 */
exports.removeAttendee = (event_id, user_id) =>
  new Promise((resolve, reject) => {
    db.run('DELETE FROM attendees WHERE event_id=? AND user_id=?', [event_id, user_id], (err) =>
      err ? reject(err) : resolve()
    );
  });

/** 列出参会者（作者可见） */
exports.listAttendees = (event_id) =>
  new Promise((resolve, reject) => {
    const sql =
      'SELECT u.user_id, u.first_name, u.last_name, u.email FROM attendees a JOIN users u ON u.user_id=a.user_id WHERE a.event_id=? ORDER BY u.user_id ASC';
    db.all(sql, [event_id], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });

/** 活动作者信息 */
exports.getCreator = (creator_id) =>
  new Promise((resolve, reject) => {
    const sql = 'SELECT user_id AS creator_id, first_name, last_name, email FROM users WHERE user_id=?';
    db.get(sql, [creator_id], (err, row) => (err ? reject(err) : resolve(row)));
  });

/** 问题列表（按问题ID降序） */
exports.listQuestions = (event_id) =>
  new Promise((resolve, reject) => {
    const sql = `SELECT q.question_id, q.question, q.votes, u.user_id, u.first_name
                 FROM questions q JOIN users u ON u.user_id=q.asked_by
                 WHERE q.event_id=? ORDER BY q.question_id DESC`;
    db.all(sql, [event_id], (err, rows) => (err ? reject(err) : resolve(rows)));
  });

/** 搜索 */
exports.search = ({ limit, offset, status, query, authUserId }) =>
  new Promise((resolve, reject) => {
    const where = [];
    const params = [];

    if (status === 'OPEN') where.push('e.close_registration != -1');
    if (status === 'ARCHIVE') where.push('e.close_registration = -1');
    if (status === 'MY_EVENTS') {
      where.push('e.creator_id = ?');
      params.push(authUserId);
    }
    if (status === 'ATTENDING') {
      where.push(`EXISTS (SELECT 1 FROM attendees a 
                       WHERE a.event_id = e.event_id AND a.user_id = ?)
              AND e.creator_id <> ?`);
        params.push(authUserId, authUserId);
      }

    if (query) {
      const like = `%${String(query).toLowerCase()}%`;
      where.push('(LOWER(e.name) LIKE ? OR LOWER(e.description) LIKE ? OR LOWER(e.location) LIKE ?)');
      params.push(like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const sql = `SELECT e.* FROM events e ${whereSql} ORDER BY e.event_id ASC LIMIT ? OFFSET ?`;

    db.all(sql, [...params, Number(limit), Number(offset)], (err, rows) => {
      if (err) return reject(err);
      resolve(
        rows.map((r) => ({
          event_id: r.event_id,
          name: r.name,
          description: r.description,
          location: r.location,
          start: r.start_date,             // 映射为 API 字段名 start
          close_registration: r.close_registration,
          max_attendees: r.max_attendees,
          creator_id: r.creator_id
        }))
      );
    });
  });
