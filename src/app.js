const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const buildContainer = require('./container');
const createRoutes = require('./routes');
const path = require('path');

function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors());

  app.use(express.json({ limit: '100kb' }));
  app.use(mongoSanitize());


  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

 
    app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/health', function health(req, res) {
    res.json({ status: 'ok', uptime: process.uptime() });
  });


  app.use('/api', createRoutes(buildContainer()));

  app.use(notFoundHandler);

  
  app.use(errorHandler);

  return app;
}

module.exports = createApp;