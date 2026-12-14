const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'npm_output_log.txt');
fs.writeFileSync(logFile, 'Starting npm install spawn diagnostic with CI=true...\n');

const env = { ...process.env, CI: 'true', NPM_CONFIG_YES: 'true' };

// Resolve cmd on Windows just in case
const cmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

console.log(`Spawning ${cmd} with CI=true env and shell: true...`);
const child = spawn(cmd, ['install', '--registry=https://registry.npmmirror.com', '--no-audit', '--no-fund', '--no-progress'], {
  cwd: __dirname,
  env,
  shell: true
});

child.stdout.on('data', (data) => {
  const text = data.toString();
  fs.appendFileSync(logFile, 'STDOUT: ' + text);
  console.log('stdout: ' + text);
});

child.stderr.on('data', (data) => {
  const text = data.toString();
  fs.appendFileSync(logFile, 'STDERR: ' + text);
  console.error('stderr: ' + text);
});

child.on('error', (err) => {
  fs.appendFileSync(logFile, 'SPAWN ERROR: ' + err.message + '\n');
  console.error('spawn error: ' + err.message);
});

child.on('close', (code) => {
  fs.appendFileSync(logFile, `Process exited with code ${code}\n`);
  console.log(`Process exited with code ${code}`);
});
