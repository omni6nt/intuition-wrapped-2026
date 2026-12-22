import { readFile } from 'node:fs/promises';

export async function loadDataset(name, base = new URL('../../data/', import.meta.url)) {
  if (!/^[a-z0-9-]+$/.test(name)) throw Error('Invalid dataset name');
  const raw = await readFile(new URL(name + '.json', base), 'utf8');
  const dataset = JSON.parse(raw);
  if (dataset.schemaVersion !== 1 || dataset.dataset !== name || !Array.isArray(dataset.records) ||
    Date.parse(dataset.dateCoverage?.startInclusive) >= Date.parse(dataset.dateCoverage?.endExclusive) ||
    !dataset.provenance?.asOf) throw Error('Invalid dataset envelope');
  const ids = new Set();
  for (const record of dataset.records) {
    if (!record.id || !record.verification || ids.has(record.id)) throw Error('Invalid or duplicate record');
    ids.add(record.id);
  }
  return dataset;
}
