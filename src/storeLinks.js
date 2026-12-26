import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.resolve(__dirname, '../store-links.json');

export function loadStoreLinksConfig() {
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getStoreLinkEntry(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return null;
  const all = loadStoreLinksConfig();
  return all[clean] || null;
}

export function updateStoreLinkEntry(slug, name, url) {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean || !url) return;
  try {
    const current = loadStoreLinksConfig();
    current[clean] = {
      name: String(name || current[clean]?.name || clean),
      url: String(url)
    };
    fs.writeFileSync(configPath, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
  } catch {
    // Ignore read-only filesystem errors (e.g. serverless environments)
  }
}
