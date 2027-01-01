import assert from 'node:assert/strict';
import test from 'node:test';
import {installAnalytics, onRouteDidUpdate} from '../src/analytics.mjs';

function browserAt(url) {
  const scripts = [];
  return {
    location: new URL(url),
    document: {
      getElementById: (id) => scripts.find((tag) => tag.id === id),
      createElement: (name) => ({name}),
      head: {append: (tag) => scripts.push(tag)},
    },
    scripts,
  };
}

test('previews never load the tag or initialize a tracking queue', () => {
  for (const url of [
    'http://localhost:3000/agent-blog/',
    'http://127.0.0.1:3000/agent-blog/loop-engineering/',
    'https://preview.example.org/agent-blog/',
    'https://victorstack-ai.github.io.example.org/agent-blog/',
    'http://victorstack-ai.github.io/agent-blog/',
    'https://victorstack-ai.github.io/agent-blog-preview/',
    'https://victorstack-ai.github.io/another-project/',
  ]) {
    const preview = browserAt(url);
    installAnalytics(preview);
    assert.deepEqual(preview.scripts, [], url);
    assert.equal(preview.dataLayer, undefined, url);
    assert.equal(preview.gtag, undefined, url);
  }
});

test('a live deep link queues one config and leaves route changes to GA4', (t) => {
  const browser = browserAt('https://victorstack-ai.github.io/agent-blog/loop-engineering/?utm_source=linkedin');
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });

  onRouteDidUpdate({previousLocation: null});
  assert.equal(browser.scripts.length, 1);
  const [tag] = browser.scripts;
  assert.equal(tag.name, 'script');
  assert.equal(tag.async, true);
  assert.equal(tag.src, 'https://www.googletagmanager.com/gtag/js?id=G-5ZHGQKTFLT');

  onRouteDidUpdate({previousLocation: null});
  onRouteDidUpdate({previousLocation: browser.location});
  assert.equal(browser.scripts.length, 1);
  assert.equal(browser.dataLayer.length, 2);
  assert.equal(browser.dataLayer[0][0], 'js');
  assert.deepEqual(Array.from(browser.dataLayer[1]), ['config', 'G-5ZHGQKTFLT']);
});
