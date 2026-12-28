import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ensureMySqlRunning, ping, closeDb, query } from '../src/db/connection.js';
import config from '../src/config.js';

const cmd = process.argv[2] || 'status';
const junction = 'C:/Users/Public/dib-bio-mysql';

try {
  if (cmd === 'start') {
    const started = await ensureMySqlRunning();
    console.log(started ? 'MySQL 便携版已就绪' : 'MySQL 未启动，请检查 .runtime 与 .env 配置');
    process.exitCode = started ? 0 : 1;
  } else if (cmd === 'status') {
    await ping();
    const rows = await query('SELECT VERSION() AS version, @@port AS port, @@datadir AS datadir');
    console.log(JSON.stringify(rows[0], null, 2));
  } else if (cmd === 'stop') {
    const adminExe = path.join(config.mysqlRuntimeDir, 'bin', 'mysqladmin.exe');
    if (!fs.existsSync(adminExe)) throw new Error('未找到便携版 mysqladmin.exe');
    const cnf = path.join(junction, '.runtime', 'my.cnf');
    execFileSync(adminExe, [`--defaults-file=${cnf}`, '-u', 'root', 'shutdown'], { cwd: junction, stdio: 'pipe' });
    console.log('MySQL 便携版已关闭');
  } else {
    throw new Error(`未知命令：${cmd}（可选 start / status / stop）`);
  }
} catch (err) {
  console.error('操作失败：' + err.message);
  if (cmd === 'status') console.error('提示：可先执行 npm run db:start');
  process.exitCode = 1;
} finally {
  await closeDb();
}
