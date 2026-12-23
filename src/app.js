const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const config = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const buildContainer = require('./container');
const createRoutes = require('./routes');

function createApp() {
  const app = express();
  app.set('trust proxy', config.trustProxy);

  const openapi = YAML.load(path.join(__dirname, 'docs', 'openapi.yaml'));
  app.use('/api/docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Issue Tracker API' }));
  app.get('/api/openapi.json', function openapiJson(req, res) {
    res.json(openapi);
  });

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));

  app.use(express.json({ limit: '100kb' }));
  app.use(mongoSanitize());

  if (config.nodeEnv !== 'test') {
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
