import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { createApp } from './server/app.ts';
import { getDb } from './server/db.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const db = getDb();
  await db.ensureReady();
  const app = createApp(db);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lentera SIMATA v2.2.1 Full-Stack server running on http://localhost:${PORT}`);
    console.log(`Database (${db.dialect}): ${db.dbLabel}`);
    console.log(`Super Admin email: ${db.superAdminEmail}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      void db
        .close()
        .catch(() => {
          // Ignore close errors during shutdown
        })
        .finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void startServer();
