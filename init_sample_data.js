const db = require('./database');

// 示例数据
const sampleData = {
  users: [
    {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john.doe@example.com',
      password: 'password123', // 实际应用中应该加密
      salt: 'somesalt',
      session_token: 'token123'
    },
    {
      first_name: 'Jane',
      last_name: 'Smith',
      email: 'jane.smith@example.com',
      password: 'password456',
      salt: 'anothersalt',
      session_token: 'token456'
    }
  ],
  events: [
    {
      name: 'Technology Conference 2024',
      description: 'A conference about the latest in technology and innovation. Join industry experts for insightful talks and networking opportunities.',
      location: 'Grand Convention Center, New York',
      start_date: Math.floor(Date.now() / 1000) + 86400 * 7, // 7天后
      close_registration: Math.floor(Date.now() / 1000) + 86400 * 5, // 5天后
      max_attendees: 200,
      creator_id: 1
    },
    {
      name: 'Startup Meetup',
      description: 'Connect with other entrepreneurs and share ideas. Perfect for founders looking to network and find collaborators.',
      location: 'Innovation Hub, San Francisco',
      start_date: Math.floor(Date.now() / 1000) + 86400 * 3, // 3天后
      close_registration: Math.floor(Date.now() / 1000) + 86400 * 2, // 2天后
      max_attendees: 50,
      creator_id: 2
    },
    {
      name: 'Web Development Workshop',
      description: 'Learn modern web development techniques from experienced developers. Hands-on workshop with practical exercises.',
      location: 'Tech Academy, London',
      start_date: Math.floor(Date.now() / 1000) + 86400 * 14, // 14天后
      close_registration: Math.floor(Date.now() / 1000) + 86400 * 10, // 10天后
      max_attendees: 30,
      creator_id: 1
    }
  ]
};

// 插入示例数据
async function insertSampleData() {
  try {
    console.log('Inserting sample data...');

    // 插入用户
    for (const user of sampleData.users) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO users (first_name, last_name, email, password, salt, session_token)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [user.first_name, user.last_name, user.email, user.password, user.salt, user.session_token],
          function(err) {
            if (err && !err.message.includes('UNIQUE')) {
              reject(err);
            } else {
              if (err) {
                console.log(`User ${user.email} already exists`);
              } else {
                console.log(`Inserted user: ${user.email}`);
              }
              resolve();
            }
          }
        );
      });
    }

    // 插入事件
    for (const event of sampleData.events) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO events (name, description, location, start_date, close_registration, max_attendees, creator_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [event.name, event.description, event.location, event.start_date, event.close_registration, event.max_attendees, event.creator_id],
          function(err) {
            if (err) {
              reject(err);
            } else {
              console.log(`Inserted event: ${event.name}`);
              resolve();
            }
          }
        );
      });
    }

    console.log('Sample data insertion completed successfully!');
  } catch (error) {
    console.error('Error inserting sample data:', error);
  } finally {
    db.close();
  }
}

// 运行脚本
insertSampleData();