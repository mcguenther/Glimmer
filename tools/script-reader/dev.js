import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

// The reader links into the game preview, so both run together. A preview that is already open is used as it is.
const config = path => ({ configFile: fileURLToPath(new URL(path, import.meta.url)) });

const reader = await createServer(config('./vite.config.js'));
await reader.listen();
console.log('\n  Script reader');
reader.printUrls();

const game = await createServer(config('../playtest-p1/vite.config.js'));
try {
  await game.listen();
  console.log('\n  Game preview');
  game.printUrls();
} catch (error) {
  await game.close();
  if (!/already in use/.test(error.message)) throw error;
  console.log(`\n  Port ${game.config.server.port} is in use. Links into the game open the server which runs there.`);
}
