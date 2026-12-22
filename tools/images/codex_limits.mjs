// Prints the used share of the ChatGPT plan's Codex allowance. Usage: node tools/images/codex_limits.mjs <codex-executable>
import { spawn } from 'node:child_process';

const codex = spawn(process.argv[2], ['app-server'], { stdio: ['pipe', 'pipe', 'ignore'] });
const send = message => codex.stdin.write(JSON.stringify(message) + '\n');
const end = (text, code) => { console.log(text); codex.kill(); process.exit(code); };
const share = part => part ? `${part.usedPercent}% of ${Math.round(part.windowDurationMins / 60)} h` : 'none';
let buffer = '';
codex.on('error', error => end(error.message, 1));
codex.stdin.on('error', () => {});
codex.stdout.on('data', (data) => {
  buffer += data;
  const lines = buffer.split('\n');
  buffer = lines.pop();
  for (const line of lines) {
    let message;
    try { message = JSON.parse(line); } catch { continue; }
    if (message.id === 1) {
      send({ method: 'initialized' });
      send({ id: 2, method: 'account/rateLimits/read' });
    }
    if (message.id === 2) {
      const limits = message.result?.rateLimits;
      if (!limits) end(JSON.stringify(message.error ?? message.result), 1);
      end(`${new Date().toISOString()} used: ${share(limits.primary)}, ${share(limits.secondary)}; credits: ${limits.credits?.hasCredits ?? 'unknown'}`, 0);
    }
  }
});
send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'image-tools', version: '1.0' } } });
setTimeout(() => end('no answer from Codex', 1), 30000);
