const express = require('express');
const morgan  = require('morgan');
const bodyParser = require('body-parser');
const cors = require('cors');
const errorHandler = require('./app/middleware/errorHandler');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const loginController = require('./app/controllers/user.controller').login;




const app = express();
app.use(cors());
app.use(helmet());

// Server port
const HTTP_PORT = process.env.PORT || 3333;;

const loginLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 分钟
  max: 5, // 每个 IP 最大请求次数
  message: 'Too many login attempts, please try again later.',
});


// Start server
app.listen(HTTP_PORT, () => {
    console.log('Server running on port: ' + HTTP_PORT);
});

// Logging
app.use(morgan('tiny'));

// Body parser
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Root endpoint
app.get('/', (req, res, next) => {
    res.json({'status': 'Alive'});
});

// Other API endpoints: Links go here...
// You can uncomment the below four lines as you implement the functionality - we'll discuss this structure in week three.
require('./app/routes/user.server.routes')(app);
require('./app/routes/event.server.routes')(app);
require('./app/routes/question.server.routes')(app);
require('dotenv').config(); // 加载 .env 文件



// Default response for any other request
app.use((req, res) => {
    res.sendStatus(404);
});
app.use(errorHandler);
app.post('/login', loginLimiter, loginController);
