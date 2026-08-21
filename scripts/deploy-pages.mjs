// Publishes the built app to the gh-pages branch.
//
//   npm run deploy
//
// The branch holds only the contents of dist/, which is what GitHub Pages
// serves. History is intentionally not kept: each deploy is a fresh commit.

import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const dist = path.join(root, 'dist')
const BRANCH = 'gh-pages'

function run(cmd, args, cwd, options = {}) {
  const result = spawnSync(cmd, args, { cwd, stdio: 'inherit', ...options })
  if (result.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed`)
  }
}

function capture(cmd, args, cwd) {
  const result = spawnSync(cmd, args, { cwd, encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim() : ''
}

const remote = capture('git', ['remote', 'get-url', 'origin'], root)
if (!remote) throw new Error('No "origin" remote found')

const staging = await mkdtemp(path.join(tmpdir(), 'smalltalk-pages-'))
try {
  await cp(dist, staging, { recursive: true })
  // Stops GitHub Pages from running the output through Jekyll.
  await writeFile(path.join(staging, '.nojekyll'), '')

  run('git', ['init', '-b', BRANCH], staging)
  run('git', ['add', '-A'], staging)
  run('git', ['commit', '-m', 'Deploy SmallTalk prototype'], staging, {
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME || 'SmallTalk deploy',
      GIT_AUTHOR_EMAIL: process.env.GIT_AUTHOR_EMAIL || 'deploy@example.com',
      GIT_COMMITTER_NAME: process.env.GIT_COMMITTER_NAME || 'SmallTalk deploy',
      GIT_COMMITTER_EMAIL: process.env.GIT_COMMITTER_EMAIL || 'deploy@example.com',
    },
  })
  run('git', ['remote', 'add', 'origin', remote], staging)
  run('git', ['push', '--force', 'origin', BRANCH], staging)

  console.log(`\nPushed dist/ to ${BRANCH}.`)
} finally {
  await rm(staging, { recursive: true, force: true })
}
