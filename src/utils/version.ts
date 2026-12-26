import { readFileSync } from 'node:fs';

// npm_package_version is unset on direct launch and can describe another package, so read our own manifest.
const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

export const packageVersion: string = manifest.version;
export const userAgent = `ct.gov-mcp-server/${packageVersion}`;
