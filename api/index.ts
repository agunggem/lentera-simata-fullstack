/**
 * Vercel Serverless Function entrypoint for Lentera SIMATA v2.2.1 Full-Stack API.
 * Uses Neon/Supabase PostgreSQL automatically via DATABASE_URL / POSTGRES_URL.
 */
import { createApp } from '../server/app.ts';
import { getDb } from '../server/db.ts';

const db = getDb();
const app = createApp(db);

export default app;
