// Boost X Dec 5 entry for make.fun (Node 22, standard library only).
//
// The entry itself is the four quote posts on X, all from @yorstan_id, each
// quoting a different @makefunai post from the pool (floor post
// 2128616750208221626 and up), with the answered post liked from the same
// account. This program only hands their addresses in: it reads POSTS.json
// from the repository, checks it holds one to four distinct post addresses,
// and copies it to the output directory, then exits 0. Nothing it writes is
// scored — the house reads POSTS.json from the repository and the posts'
// reposts, quotes and likes from X.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_ADDRESS = /^https:\/\/(x\.com|twitter\.com)\/\w+\/status\/\d+$/;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
const parsed: unknown = JSON.parse(raw);

if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { posts?: unknown }).posts)) {
  fail('POSTS.json must hold an object with a "posts" list.');
}

const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must list 1 to 4 posts, found ${posts.length}.`);
}

const seen = new Set<string>();
const handles = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string' || !POST_ADDRESS.test(post)) {
    fail(`Not a post address: ${String(post)}`);
  }
  // All posts must come from one X account (the gate refuses a mixed list).
  const handle = post.split('/')[3];
  handles.add(handle);
  const id = post.split('/status/')[1];
  if (seen.has(id)) {
    fail(`Post listed twice: ${id}`);
  }
  seen.add(id);
}
if (handles.size !== 1) {
  fail(`All posts must come from one X account, found ${handles.size}.`);
}

// Clear only the entries inside the output directory, never the directory
// itself: in the grader's container it is a mount the program cannot remove,
// and deleting it would fail the run. The copy is byte for byte the file the
// repository holds, so the program's two runs write the same bytes.
mkdirSync(OUTPUT_DIR, { recursive: true });
for (const entry of readdirSync(OUTPUT_DIR)) {
  rmSync(join(OUTPUT_DIR, entry), { recursive: true, force: true });
}
copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
