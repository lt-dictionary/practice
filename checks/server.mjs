/**
 * Serves the built practice app at /practice/, the way GitHub Pages serves it beside the portal,
 * with a stand-in page for every address of the portal and of the dictionary website at /zodynas/,
 * except the few dictionary files the deck page reads, copied into checks/zodynas/.
 * A missing file under /practice/ gets status 404.
 *
 * Usage: node checks/server.mjs <built practice folder> <port>
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8'
};

const [dirArg, portArg] = process.argv.slice(2);
const root = resolve(dirArg ?? 'dist');
const port = Number(portArg ?? 4177);
const PREFIX = '/practice/';
const DICTIONARY = join(dirname(fileURLToPath(import.meta.url)), 'zodynas');

const standIn = (title, heading) => `<!doctype html><html lang="lt"><title>${title}</title><h1>${heading}</h1></html>`;

createServer((request, response) => {
	const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
	const copied = pathname.startsWith('/zodynas/') && normalize(join(DICTIONARY, pathname.slice('/zodynas/'.length)));
	if (copied && copied.startsWith(DICTIONARY) && existsSync(copied) && statSync(copied).isFile()) {
		response.writeHead(200, { 'content-type': TYPES[extname(copied)] });
		response.end(readFileSync(copied));
		return;
	}
	if (!pathname.startsWith(PREFIX)) {
		const dictionary = pathname.startsWith('/zodynas/');
		response.writeHead(200, { 'content-type': TYPES['.html'] });
		response.end(dictionary ? standIn('Žodynas', `Žodyno puslapis ${pathname.slice('/zodynas/'.length)}`) : standIn('Lietuvių kalba', 'Portalas'));
		return;
	}
	let file = normalize(join(root, pathname.slice(PREFIX.length)));
	if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
	if (!file.startsWith(root) || !existsSync(file)) {
		response.writeHead(404, { 'content-type': TYPES['.html'] });
		response.end(standIn('Nerasta', 'Puslapis nerastas'));
		return;
	}
	response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
	response.end(readFileSync(file));
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}${PREFIX}`));
