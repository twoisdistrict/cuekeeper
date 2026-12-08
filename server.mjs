import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const mekoBaseUrl = (process.env.MEKO_BASE_URL || 'http://127.0.0.1:7777').replace(/\/$/, '');
const datapackName = process.env.MEKO_DATAPACK_NAME || 'CueKeeper Cloud';
const recordPrefix = 'CueKeeper memory record ';
const allowedAuthors = new Set(['Parent', 'Teacher', 'Routine']);
const allowedVisibility = new Set(['shared', 'private']);
const allowedCues = new Set(['swimming', 'headphones', 'stomach', 'tablet', 'quiet-room']);
const allowedContexts = new Set(['breakfast', 'assembly', 'after-school']);

let datapackId = process.env.MEKO_DATAPACK_ID || '';

function mekoToken() {
  if (process.env.MEKO_TOKEN) return process.env.MEKO_TOKEN.trim();
  const candidates = [
    join(homedir(), '.local', 'bin', 'meko'),
    'meko'
  ];
  for (const candidate of candidates) {
    try {
      return execFileSync(candidate, ['token'], { encoding: 'utf8' }).trim();
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error('Meko token unavailable. Install Meko or set MEKO_TOKEN.');
}

async function mekoRequest(path, options = {}) {
  const response = await fetch(mekoBaseUrl + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + mekoToken(),
      'Content-Type': 'application/json',
      'User-Agent': 'CueKeeper/1.0',
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { detail: text };
  }
  if (!response.ok) {
    const detail = body.detail || body.error || response.statusText;
    throw new Error('Meko request failed (' + response.status + '): ' + detail);
  }
  return body.data ?? body;
}

async function resolveDatapack() {
  if (datapackId) return datapackId;
  const datapacks = await mekoRequest('/api/v1/datapacks');
  const existing = Array.isArray(datapacks)
    ? datapacks.find(item => item.datapack_name === datapackName)
    : null;
  if (existing) {
    datapackId = existing.datapack_id;
    return datapackId;
  }
  const created = await mekoRequest('/api/v1/datapacks', {
    method: 'POST',
    body: JSON.stringify({ name: datapackName })
  });
  datapackId = created.datapack_id || created.id;
  if (!datapackId) throw new Error('Meko did not return a datapack id.');
  return datapackId;
}

function parseMemoryRecord(item) {
  const raw = item?.memory || item?.data || '';
  if (typeof raw !== 'string' || !raw.startsWith(recordPrefix)) return null;
  try {
    const memory = JSON.parse(raw.slice(recordPrefix.length));
    if (!memory || typeof memory !== 'object') return null;
    if (!allowedAuthors.has(memory.author)) return null;
    if (!allowedVisibility.has(memory.visibility)) return null;
    if (!Array.isArray(memory.cues) || !memory.cues.every(cue => allowedCues.has(cue))) return null;
    if (!Array.isArray(memory.contexts) || !memory.contexts.every(context => allowedContexts.has(context))) return null;
    if (typeof memory.text !== 'string' || !memory.text.trim()) return null;
    return {
      id: String(memory.id || item.id),
      mekoId: item.id,
      author: memory.author,
      visibility: memory.visibility,
      cues: memory.cues,
      contexts: memory.contexts,
      text: memory.text.trim()
    };
  } catch {
    return null;
  }
}

async function listMemories() {
  const id = await resolveDatapack();
  const result = await mekoRequest('/api/v1/datapacks/' + encodeURIComponent(id) + '/search', {
    method: 'POST',
    body: JSON.stringify({
      query: 'CueKeeper memory record Parent Teacher Routine shared private swimming headphones stomach tablet quiet room',
      limit: 100,
      force_source: 'memory',
      agent_id: 'cuekeeper'
    })
  });
  const items = result?.results?.memory || [];
  const byId = new Map();
  for (const item of items) {
    const memory = parseMemoryRecord(item);
    if (memory) byId.set(memory.id, memory);
  }
  return [...byId.values()];
}

function validateMemory(input) {
  if (!input || typeof input !== 'object') throw new Error('Memory body is required.');
  const memory = {
    id: String(input.id || 'memory-' + Date.now()),
    author: input.author,
    visibility: input.visibility,
    cues: input.cues,
    contexts: input.contexts,
    text: typeof input.text === 'string' ? input.text.trim() : ''
  };
  if (!allowedAuthors.has(memory.author)) throw new Error('Invalid memory author.');
  if (!allowedVisibility.has(memory.visibility)) throw new Error('Invalid memory visibility.');
  if (!Array.isArray(memory.cues) || !memory.cues.length || !memory.cues.every(cue => allowedCues.has(cue))) {
    throw new Error('Invalid memory cue.');
  }
  if (!Array.isArray(memory.contexts) || !memory.contexts.length || !memory.contexts.every(context => allowedContexts.has(context))) {
    throw new Error('Invalid memory context.');
  }
  if (!memory.text || memory.text.length > 1000) throw new Error('Memory text must be 1-1000 characters.');
  return memory;
}

async function addMemory(input) {
  const memory = validateMemory(input);
  const existing = await listMemories();
  const duplicate = existing.find(item => item.id === memory.id);
  if (duplicate) return duplicate;
  const id = await resolveDatapack();
  const result = await mekoRequest('/api/v1/datapacks/' + encodeURIComponent(id) + '/memories', {
    method: 'POST',
    body: JSON.stringify({
      text: recordPrefix + JSON.stringify(memory),
      agent_id: 'cuekeeper-' + memory.author.toLowerCase()
    })
  });
  const saved = result?.results?.[0];
  return { ...memory, mekoId: saved?.id || null };
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error('Request body too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://' + host + ':' + port);
    if (request.method === 'GET' && url.pathname === '/') {
      const html = await readFile(join(root, 'index.html'), 'utf8');
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      response.end(html);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/health') {
      const id = await resolveDatapack();
      sendJson(response, 200, { ok: true, meko: 'connected', datapack: datapackName, datapackId: id });
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/memories') {
      sendJson(response, 200, { memories: await listMemories() });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/api/memories') {
      sendJson(response, 201, { memory: await addMemory(await readJson(request)) });
      return;
    }
    sendJson(response, 404, { error: 'Not found' });
  } catch (error) {
    sendJson(response, 500, { error: error.message });
  }
});

server.listen(port, host, () => {
  console.log('CueKeeper running at http://' + host + ':' + port);
  console.log('Meko datapack: ' + datapackName + ' via ' + mekoBaseUrl);
});
