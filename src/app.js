// Builds the Express app. Does NOT start listening - server.js does that.
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

// Trust the first reverse proxy (Render) so req.ip and HTTPS metadata are accurate.
app.set('trust proxy', 1);

// Middleware runs in this order for every request.
if (env.nodeEnv !== 'test') app.use(morgan('dev'));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, done) => done(null, !origin || env.corsOrigins.includes(origin)),
  })
);
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Hub Contract: every endpoint lives under /api/v1
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
