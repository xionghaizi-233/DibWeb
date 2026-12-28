import { closeDb, ensureMySqlRunning } from './connection.js';
import { migrateUp } from './migrate.js';
import { seedIfEmpty } from '../repositories/site.repo.js';
import { createLogger } from '../lib/logger.js';

const log = createLogger('seed');
await ensureMySqlRunning();
await migrateUp();
const seeded = await seedIfEmpty();
log.info({ seeded }, seeded ? 'initial_content_seeded' : 'content_already_exists');
await closeDb();
