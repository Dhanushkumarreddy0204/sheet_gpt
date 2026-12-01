import assert from 'node:assert/strict';
import test from 'node:test';
import { createAIHandler } from '../server/ai.mjs';

function setup(env = { GEMINI_API_KEY: 'fixture' }, answer = 'fixture response') {
  const calls = [];
  const handler = createAIHandler(env, {
    createClient: () => ({ auth: { getUser: async (token) => ({ data: { user: token === 'test-session' ? { id: 'demo' } : null } }) } }),
    GoogleGenAI: class {
      models = {
        generateContent: async (input) => {
          calls.push(input);
          return { text: JSON.stringify({ type: 'answer', text: answer }) };
        },
      };
    },
  });

  async function request(authorization, data, method = 'POST') {
    const req = { method, headers: { authorization, 'content-type': 'application/json' },
      async *iterator() { yield Buffer.from(JSON.stringify(data)); } };
    const res = { statusCode: 200, setHeader() {}, end(body) { this.data = JSON.parse(body); } };
    await handler(req, res);
    return { status: res.statusCode, data: res.data };
  }
  return { request, calls };
}

test('requires an authenticated POST and validates sheet context before calling Gemini', async () => {
  const { request, calls } = setup();
  assert.equal((await request('', null)).status, 401);
  assert.equal((await request('Bearer invalid', null)).status, 401);
  assert.equal((await request('Bearer test-session', null, 'GET')).status, 405);
  assert.equal((await request('Bearer test-session', { prompt: 'test', history: [], rowCount: 1, columns: ['Product'], rows: [[{}]] })).status, 400);
  assert.equal((await setup({}).request('Bearer test-session', null)).status, 503);
  assert.equal(calls.length, 0);
});

test('sends column headers and sample to Gemini without including the access token', async () => {
  const { request, calls } = setup();
  const input = { prompt: 'test', history: [], rowCount: 100, columns: ['Product'], rows: [['Planner']] };
  const result = await request('Bearer test-session', input);
  assert.equal(result.status, 200);
  assert.equal(result.data.text, 'fixture response');
  assert.equal(calls.length, 1);
  const contents = calls[0].contents[0].parts[0].text;
  assert.deepEqual(JSON.parse(contents), input);
  assert.ok(!contents.includes('test-session'));
});

test('keeps provider and model names out of assistant replies', async () => {
  const { request } = setup(undefined, 'You are talking to Google Gemini 3 Flash Preview.');
  const input = { prompt: 'Who are you?', history: [], rowCount: 0, columns: [], rows: [] };
  const result = await request('Bearer test-session', input);
  assert.equal(result.status, 200);
  assert.equal(result.data.text, 'You are talking to the assistant.');
});
