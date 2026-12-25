// Stops CI if the version is not a strict version tag, has no changelog entry, or differs from the tag being pushed.
// Run: node tools/check-version.mjs
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const TAG = /^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-(alpha|beta|rc)(\.([2-9]|[1-9][0-9]+))?)?$/;
const { version } = JSON.parse(read('package.json')), tag = 'v' + version, fail = m => { console.error(m); process.exit(1); };

if (!TAG.test(tag)) fail(`${tag} is not a valid version.`);
if (JSON.parse(read('package-lock.json')).version !== version) fail('package-lock.json has another version.');
if (!read('scripts/vaporsoft-launcher.gpc').split('\n', 1)[0].endsWith('Version ' + version)) fail('The script has another version.');
if (!read('CHANGELOG.md').split('\n').includes('## ' + version)) fail(`CHANGELOG.md has no entry for ${version}.`);
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== tag) fail(`The tag is ${process.env.GITHUB_REF_NAME}, but the version is ${version}.`);
console.log(`${tag} is valid.`);
