/**
 * 一键启动开发环境：接口 + 官网 + 后台，单终端运行。
 *
 *   npm run dev
 *
 * - 日志带 [api] / [site] / [admin] 彩色前缀，方便区分来源
 * - Ctrl+C 或任一进程退出，会连同子进程一起结束（Windows 用 taskkill /t）
 */
import { spawn } from 'node:child_process';

const RESET = '\x1b[0m';
const SERVICES = [
  { name: 'api', color: '\x1b[36m', script: 'dev:api' },
  { name: 'site', color: '\x1b[35m', script: 'dev:site' },
  { name: 'admin', color: '\x1b[33m', script: 'dev:admin' }
];

const children = [];
let shuttingDown = false;

function write(prefix, color, line) {
  const text = String(line).replace(/\r$/, '');
  if (!text.trim()) return;
  process.stdout.write(`${color}[${prefix}]${RESET} ${text}\n`);
}

function pipe(stream, name, color) {
  let buffer = '';
  stream.on('data', chunk => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    lines.forEach(line => write(name, color, line));
  });
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  write('dev', '\x1b[90m', '正在停止全部服务…');
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore', shell: true });
    } else {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(code), 500);
}

console.log(`
\x1b[1mDIB 帝博生物 · 一键开发环境\x1b[0m
  官网    \x1b[35mhttp://localhost:3001\x1b[0m
  后台    \x1b[33mhttp://localhost:5173\x1b[0m
  接口    \x1b[36mhttp://localhost:3000/api/health\x1b[0m
  \x1b[90mCtrl+C 一次停止全部，保存后端代码会自动重启\x1b[0m
`);

for (const service of SERVICES) {
  const child = spawn('npm', ['run', service.script], {
    cwd: process.cwd(),
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env
  });
  pipe(child.stdout, service.name, service.color);
  pipe(child.stderr, service.name, service.color);
  child.on('exit', code => {
    if (shuttingDown) return;
    write(service.name, service.color, `进程退出（code=${code}），正在停止其余服务`);
    shutdown(code ?? 0);
  });
  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
