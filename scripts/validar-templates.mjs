import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';

const staged = process.argv.includes('--staged');
const files = staged
    ? execFileSync('git', ['ls-files', '--cached', '-z', '--', '*.html'], { encoding: 'utf8' }).split('\0').filter(Boolean)
    : readdirSync('.').filter(name => name.endsWith('.html'));

let total = 0;
for (const file of files) {
    const html = staged
        ? execFileSync('git', ['show', ':' + file], { encoding: 'utf8' })
        : readFileSync(file, 'utf8');

    for (const match of html.matchAll(/{{([\s\S]*?)}}/g)) {
        total++;
        try {
            new Script('(' + match[1] + '\n)');
        } catch (error) {
            const line = html.slice(0, match.index).split('\n').length;
            console.error(file + ':' + line + ' — ' + error.message);
            process.exitCode = 1;
        }
    }
}
if (!process.exitCode) console.log(total + ' interpolações Vue verificadas.');
