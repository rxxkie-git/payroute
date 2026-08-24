import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

import { apiRateLimiter } from './middleware/rateLimit.middleware';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
import pinoHttp from 'pino-http';
import { logger } from './utils/logger';
import { register } from './utils/metrics';

app.use(pinoHttp({ logger }));

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.use('/api/v1', apiRateLimiter, routes);

app.use(errorHandler);

export default app;
