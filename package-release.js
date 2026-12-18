const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', windowsHide: true })
}
if (git('status', '--porcelain').trim())
  throw Error('Commit the intended release files first. The working tree has changes.')
const files = git('ls-tree', '-r', '-z', '--name-only', 'HEAD').split('\0').filter(Boolean)
const blocked = files.filter((file) =>
  /(^|\/)(private|node_modules|\.env(?!\.example$)|.*\.(log|pem|key|pfx|zip)$)/i.test(file),
)
if (blocked.length) throw Error('Review sensitive paths before packaging: ' + blocked.join(', '))
const example = git('show', 'HEAD:.env.example')
for (const key of ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY']) {
  const entries = example
    .split(/\r?\n/)
    .filter((line) => new RegExp('^\\s*(?:export\\s+)?' + key + '\\s*=').test(line))
  if (entries.length !== 1 || entries[0] !== key + '=')
    throw Error('Example key must be empty: ' + key)
}
const name = 'Shipshot-source.zip'
git('archive', '--format=zip', '--prefix=shipshot/', '-o', name, 'HEAD')
const digest = createHash('sha256').update(fs.readFileSync(name)).digest('hex')
fs.writeFileSync(name + '.sha256', digest + '  ' + name + '\n')
console.log(git('rev-parse', '--short', 'HEAD').trim(), files.length + ' files', name, digest)
