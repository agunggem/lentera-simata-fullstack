import { createApp } from '../server/app.ts';
import { getDb } from '../server/db.ts';

const db = getDb();
const app = createApp(db);

export default app;
