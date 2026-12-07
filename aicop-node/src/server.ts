import { createApp } from './app';
import { checkDbConnection } from './config/database';
import { env } from './config/env';

async function bootstrap() {
  try {
    await checkDbConnection();
    console.log(`[AICOP] Connected to MySQL (${env.db.host}:${env.db.port}/${env.db.name})`);
  } catch (err) {
    console.warn(
      '[AICOP] Warning: MySQL connection could not be verified on startup. Ensure MySQL is running and database.sql is imported.',
      (err as Error).message
    );
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[AICOP] API server running on http://localhost:${env.port}`);
  });
}

bootstrap();
