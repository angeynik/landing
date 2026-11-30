import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

// Заявки хранятся построчно в JSON Lines: дозапись одной строки не портит файл
// даже при сбое, а файл легко читать и переносить.
export function createLeadStore(dataDir) {
  const file = path.join(dataDir, 'leads.jsonl');
  let ready;
  const ensureDir = () => (ready ??= mkdir(dataDir, { recursive: true }));

  return {
    file,
    async add(lead, meta = {}) {
      await ensureDir();
      const record = { id: randomUUID(), createdAt: new Date().toISOString(), ...lead, ...meta };
      await appendFile(file, JSON.stringify(record) + '\n', 'utf8');
      return record;
    },
    async list() {
      let text;
      try {
        text = await readFile(file, 'utf8');
      } catch (err) {
        if (err.code === 'ENOENT') return [];
        throw err;
      }
      const out = [];
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try { out.push(JSON.parse(line)); } catch { /* повреждённую строку пропускаем */ }
      }
      return out.reverse();
    },
  };
}
