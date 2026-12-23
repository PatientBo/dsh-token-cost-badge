import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.resolve(here, '..', 'client.js'), 'utf8');

function loadPlugin() {
  let definition;
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load(d) { definition = d; } } } });
  assert.equal(definition.id, 'dsh-token-cost-badge');
  const React = { createElement(type, props, ...children) { return { type, props, children }; } };
  const plugin = definition.factory(name => {
    if (name === 'react') return React;
    throw new Error(`unexpected require: ${name}`);
  });
  let registration;
  let dictionaries;
  plugin.apply({
    effect(fn) { fn(); return () => {}; },
    locale: { register(ns, dicts) { dictionaries = { ns, dicts }; return () => {}; } },
    slots: {
      inject(_name, fn) { fn(); return () => {}; },
      register(options, component) { registration = { options, component }; return () => {}; },
    },
  });
  return { plugin, registration, dictionaries };
}

function translator(dict) {
  return (key, params = {}) => (dict[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
}

function usage(overrides = {}) {
  return {
    uncachedInputTokens: 100000,
    cacheReadTokens: 1000000,
    cacheWriteTokens: 0,
    outputTokens: 50000,
    reasoningTokens: 10000,
    totalTokens: 1150000,
    routes: [{ provider: 'deepseek-account', model: 'deepseek-flash' }],
    ...overrides,
  };
}

function render(loaded, iso, options = {}) {
  const data = usage(options.usage);
  const node = {
    kind: 'turn-tail',
    data: {
      tokenUsage: data,
      time: Date.parse(iso),
      closing: { finalNode: { messageId: 'msg-1' }, time: Date.parse(iso) },
    },
  };
  const snapshot = { nodes: { values: () => [node] } };
  return loaded.registration.component({
    messageId: 'msg-1',
    useChat: selector => selector(snapshot),
    t: translator(loaded.dictionaries.dicts[options.locale ?? 'zh']),
  });
}

const loaded = loadPlugin();

test('registers the chat action slot and both locales', () => {
  assert.equal(loaded.registration.options.name, 'conversation.chat.assistant-actions');
  assert.equal(loaded.registration.options.id, 'token-cost-badge');
  assert.equal(loaded.registration.options.order, 30);
  assert.equal(loaded.registration.options.locale, 'token-cost-badge');
  assert.deepEqual(Object.keys(loaded.dictionaries.dicts).sort(), ['en', 'zh']);
});

test('prices a deepseek-flash turn at peak and off-peak', () => {
  const peak = render(loaded, '2026-12-22T17:00:00+08:00');
  assert.equal(peak.children[0], '1,150,000 tokens · ≈ ¥0.640');
  assert.match(peak.props.title, /deepseek-flash（高峰时段）/);

  const offpeak = render(loaded, '2026-12-22T19:00:00+08:00');
  assert.equal(offpeak.children[0], '1,150,000 tokens · ≈ ¥0.320');
  assert.match(offpeak.props.title, /deepseek-flash（空闲时段）/);

  const weekend = render(loaded, '2026-12-26T10:00:00+08:00');
  assert.equal(weekend.children[0], '1,150,000 tokens · ≈ ¥0.320');
});

test('counts cache-write input at the cache-miss price', () => {
  const out = render(loaded, '2026-12-22T17:00:00+08:00', {
    usage: usage({ uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 1000, outputTokens: 0, reasoningTokens: 0, totalTokens: 1000 }),
  });
  assert.equal(out.children[0], '1,000 tokens · ≈ ¥0.0020');
});

test('unknown or mixed-route models show tokens only', () => {
  const unknown = render(loaded, '2026-12-22T17:00:00+08:00', {
    usage: usage({ routes: [{ provider: 'other', model: 'unknown-model' }] }),
  });
  assert.equal(unknown.children[0], '1,150,000 tokens');
  assert.doesNotMatch(unknown.children[0], /¥/);

  const mixed = render(loaded, '2026-12-22T17:00:00+08:00', {
    usage: usage({ routes: [{ provider: 'deepseek-account', model: 'deepseek-flash' }, { provider: 'deepseek-account', model: 'deepseek-v4-pro' }] }),
  });
  assert.equal(mixed.children[0], '1,150,000 tokens');
});

test('returns null for missing or zero usage', () => {
  assert.equal(loaded.registration.component({
    messageId: 'missing',
    useChat: selector => selector({ nodes: { values: () => [] } }),
    t: translator(loaded.dictionaries.dicts.zh),
  }), null);

  const zero = render(loaded, '2026-12-22T17:00:00+08:00', {
    usage: usage({ uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0, reasoningTokens: 0, totalTokens: 0 }),
  });
  assert.equal(zero, null);
});

test('renders English and exposes the breakdown in the title', () => {
  const out = render(loaded, '2026-12-22T17:00:00+08:00', { locale: 'en' });
  assert.equal(out.children[0], '1,150,000 tokens · ≈ ¥0.640');
  assert.match(out.props.title, /Priced model: deepseek-flash \(peak hours\)/);
  assert.match(out.props.title, /Cache-hit input: 1,000,000 tokens/);
  assert.match(out.props.title, /Reasoning subset: 10,000 tokens/);
});
