import { spawnSync } from 'node:child_process';

const steps = [
  ['validate:content', 'npm.cmd', ['run', 'validate:content']],
  ['typecheck', 'npm.cmd', ['run', 'typecheck']],
  ['lint', 'npm.cmd', ['run', 'lint']],
  ['test:unit', 'npm.cmd', ['run', 'test:unit']],
  ['verify:examples', 'npm.cmd', ['run', 'verify:examples']],
  ['build', 'npm.cmd', ['run', 'build']],
];

for (const [label, cmd, args] of steps) {
  console.log(`\n=== Running ${label} ===`);
  const res = spawnSync(cmd, args, { stdio: 'inherit', shell: true });
  if (res.status !== 0) {
    console.error(`\nStep failed: ${label} (exit ${res.status})`);
    process.exit(res.status ?? 1);
  }
}

console.log('\nAll verification checks passed!');
