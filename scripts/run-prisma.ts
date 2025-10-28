#!/usr/bin/env bun

import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';

function ensureParentDirectory(filePath: string) {
  const directory = dirname(filePath);

  if (!existsSync(directory)) {
    mkdirSync(directory, { recursive: true });
  }
}

function resolveDatabaseUrl(url: string): string {
  if (!url.startsWith('file:')) {
    return url;
  }

  const relativePath = url.slice('file:'.length);

  if (relativePath.startsWith('./') || relativePath.startsWith('../')) {
    const absolutePath = resolve(process.cwd(), relativePath);
    ensureParentDirectory(absolutePath);
    return `file:${absolutePath}`;
  }

  return url;
}

const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: bun scripts/run-prisma.ts <command> [...args]');
  process.exit(1);
}

const dbUrl = resolveDatabaseUrl(process.env.DATABASE_URL ?? 'file:./data/kuma.db');

const subprocess = Bun.spawn({
  cmd: ['bun', 'prisma', ...args],
  stdin: 'inherit',
  stdout: 'inherit',
  stderr: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: dbUrl,
  },
});

const exitCode = await subprocess.exited;

if (exitCode !== 0) {
  process.exit(exitCode);
}
