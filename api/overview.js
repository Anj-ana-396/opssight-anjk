import express from 'express';
import { overviewHandler } from '../server/overview-route.js';

const app = express();
app.get('/api/overview', overviewHandler);
app.get('/', overviewHandler);

export default app;
