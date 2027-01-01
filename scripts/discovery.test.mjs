import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const base = 'https://victorstack-ai.github.io/agent-blog/';
const read = (path) => readFileSync(new URL('../build/' + path, import.meta.url), 'utf8');

function locations(file) {
  const urls = Array.from(read(file).matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
  assert.ok(urls.length, file);
  assert.equal(new Set(urls).size, urls.length, file);
  return new Set(urls);
}

test('both sitemaps contain canonical indexable URLs and the article list matches the site', () => {
  const articles = new Set();
  for (const url of locations('sitemap.xml')) {
    assert.ok(url.startsWith(base) && url.endsWith('/'), url);
    assert.doesNotMatch(url, /[?#]/);
    const html = read(url.slice(base.length) + 'index.html');
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), url);
    assert.doesNotMatch(html, /<meta[^>]+noindex/i, url);
    assert.doesNotMatch(html, /<script[^>]*googletagmanager\.com/, url);
    if (html.includes('property="og:type" content="article"')) articles.add(url);
  }
  assert.deepEqual(locations('articles.xml'), articles);
});

test('post links identify the article and feeds omit the cross-site campaign', () => {
  const posts = [
    ['2026-12-22-on-call-at-christmas-with-drupal-wordpress-and-php', 'post-christmas-on-call'],
    ['drupal-context-mcp-integration', 'post-drupal-context'],
    ['building-a-chrome-extension-to-rip-data-out-of-jira', 'post-jira-extractor'],
  ];
  for (const [slug, placement] of posts) {
    const html = read(slug + '/index.html').replaceAll('&amp;', '&');
    const expected = 'https://victorjimenezdev.github.io/?utm_source=agent-blog&utm_medium=referral&utm_campaign=cross-site&utm_content=' + placement + '#work';
    assert.ok(html.includes('href="' + expected + '"'), slug);
  }
  for (const feed of ['rss.xml', 'atom.xml']) {
    assert.doesNotMatch(read(feed), /utm_source=agent-blog/);
  }
});
