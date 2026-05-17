const sqlite3 = require('sqlite3').verbose();

const DBSOURCE = 'db.sqlite';

let db = new sqlite3.Database(DBSOURCE, (err) => {
    if (err) {
        console.log(err.message);
        throw err;
    } else {
        console.log('Connected to the SQLite database.');

        // 创建 users 表
        db.run(`CREATE TABLE users (
            user_id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name text,
            last_name text,
            email text UNIQUE,
            password text,
            salt text,
            session_token text,
            CONSTRAINT email_unique UNIQUE (email)
        )`, (err) => {
            if (err) {
                console.log('Users table already created');
            } else {
                console.log('Users table created');
            }
        });

        // 创建 events 表
        db.run(`CREATE TABLE events (
            event_id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            description TEXT,
            location TEXT,
            start_date INTEGER,
            close_registration INTEGER,
            max_attendees INTEGER,
            creator_id INTEGER,
            FOREIGN KEY(creator_id) REFERENCES users(user_id)
        )`, (err) => {
            if (err) {
                console.log('Events table already created');
            } else {
                console.log('Events table created');
            }
        });

        // 创建 attendees 表
        db.run(`CREATE TABLE attendees (
            event_id INTEGER,
            user_id INTEGER,
            PRIMARY KEY (event_id, user_id),
            FOREIGN KEY (event_id) REFERENCES events(event_id),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`, (err) => {
            if (err) {
                console.log('Attendees table already created');
            } else {
                console.log('Attendees table created');
            }
        });

        // 创建 questions 表
        db.run(`CREATE TABLE questions (
            question_id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT,
            asked_by INTEGER,
            event_id INTEGER,
            votes INTEGER,
            FOREIGN KEY (asked_by) REFERENCES users(user_id),
            FOREIGN KEY (event_id) REFERENCES events(event_id)
        )`, (err) => {
            if (err) {
                console.log('Questions table already created');
            } else {
                console.log('Questions table created');
            }
        });

        // 创建 votes 表
        db.run(`CREATE TABLE votes (
            question_id INTEGER,
            voter_id INTEGER,
            PRIMARY KEY (question_id, voter_id),
            FOREIGN KEY (question_id) REFERENCES questions(question_id),
            FOREIGN KEY (voter_id) REFERENCES users(user_id)
        )`, (err) => {
            if (err) {
                console.log('Votes table already created');
            } else {
                console.log('Votes table created');
            }
        });

        // 添加索引
        db.run('CREATE INDEX IF NOT EXISTS idx_events_creator_id ON events (creator_id)', (err) => {
            if (err) {
                console.log('Error creating index on events.creator_id');
            } else {
                console.log('Index on events.creator_id created');
            }
        });

        db.run('CREATE INDEX IF NOT EXISTS idx_attendees_event_id_user_id ON attendees (event_id, user_id)', (err) => {
            if (err) {
                console.log('Error creating index on attendees(event_id, user_id)');
            } else {
                console.log('Index on attendees(event_id, user_id) created');
            }
        });

        db.run('CREATE INDEX IF NOT EXISTS idx_questions_event_id ON questions (event_id)', (err) => {
            if (err) {
                console.log('Error creating index on questions.event_id');
            } else {
                console.log('Index on questions.event_id created');
            }
        });
    }
});

module.exports = db;
