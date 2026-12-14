import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const vault = process.env.OBSIDIAN_VAULT;
if (!vault) throw new Error('Set OBSIDIAN_VAULT to the vault root.');
const config = resolve(vault, '.obsidian');
if (!(await stat(config)).isDirectory()) throw new Error('Missing vault configuration.');
const { id } = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
if (id !== 'mermaid-focus') throw new Error('Unexpected plugin ID.');
const target = join(config, 'plugins', id);
const files = ['main.js', 'styles.css', 'LICENSE', 'manifest.json'];
for (const name of files) await stat(join(root, name));
await mkdir(target, { recursive: true });
for (const name of files) await copyFile(join(root, name), join(target, name));
console.log('Deployed to', target);
