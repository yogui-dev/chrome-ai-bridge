import test from 'node:test';
import assert from 'node:assert/strict';
import { FlagParser } from '../../../src/presentation/cli/FlagParser.js';
import { CommandRegistry } from '../../../src/presentation/cli/CommandRegistry.js';
import { CliApp } from '../../../src/presentation/cli/CliApp.js';

test('FlagParser parses commands and flags with boolean and string values', () => {
  const parsed = FlagParser.parse(['click', '--tab', '101', '--incognito', '--selector', '#btn']);
  assert.equal(parsed.command, 'click');
  assert.equal(parsed.flags.tab, '101');
  assert.equal(parsed.flags.incognito, true);
  assert.equal(parsed.flags.selector, '#btn');
});

test('FlagParser handles empty argv gracefully', () => {
  const parsed = FlagParser.parse([]);
  assert.equal(parsed.command, null);
  assert.deepEqual(parsed.flags, {});
});

test('CommandRegistry registers and resolves commands and aliases', () => {
  const registry = new CommandRegistry();
  const dummyCmd = { name: 'status', aliases: ['health'], execute: () => 'ok' };
  registry.register(dummyCmd);

  assert.equal(registry.resolve('status'), dummyCmd);
  assert.equal(registry.resolve('health'), dummyCmd);
  assert.equal(registry.resolve('unknown'), null);
});

test('CliApp eval soporta leer codigo JavaScript desde --file inyectado (DIP)', async () => {
  const calls = [];
  const fakeApi = {
    async runAction(action, params, profile) {
      calls.push({ action, params, profile });
      return { success: true, value: 'ok' };
    }
  };
  const fakeFileReader = (filePath) => {
    assert.equal(filePath, 'C:/tmp/extract.js');
    return '(() => "hola mundo")()';
  };

  const app = new CliApp(fakeApi, fakeFileReader);
  await app.run(['eval', '--tab', '741307019', '--file', 'C:/tmp/extract.js', '--profile', 'jorge.m.arias.p@gmail.com']);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].action, 'eval_js');
  assert.deepEqual(calls[0].params, { tabId: 741307019, code: '(() => "hola mundo")()' });
  assert.equal(calls[0].profile, 'jorge.m.arias.p@gmail.com');
});

test('CliApp eval mantiene compatibilidad con --code en linea', async () => {
  const calls = [];
  const fakeApi = {
    async runAction(action, params, profile) {
      calls.push({ action, params, profile });
      return { success: true, value: 2 };
    }
  };

  const app = new CliApp(fakeApi, () => {
    throw new Error('No deberia leer archivo cuando se pasa --code');
  });
  await app.run(['eval', '--tab', '101', '--code', '1 + 1']);

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].params, { tabId: 101, code: '1 + 1' });
});
