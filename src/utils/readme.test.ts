import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReadme } from './readme';

test('parses the repository README.md content accurately', () => {
  const result = parseReadme('# hello-visitor\nit is\n');

  assert.equal(result.title, 'hello-visitor');
  assert.deepEqual(result.blocks, [
    { type: 'heading', level: 1, text: 'hello-visitor' },
    { type: 'paragraph', text: 'it is' },
  ]);
  assert.deepEqual(result.lines, ['# hello-visitor', 'it is']);
  assert.equal(result.stats.lineCount, 2);
  assert.equal(result.stats.wordCount, 4);
});

test('parses lists, code fences, and subheadings', () => {
  const sample = [
    '# Sample Project',
    '',
    '## Features',
    '- Fast startup',
    '- Clean output',
    '',
    '```ts',
    'const x = 1;',
    '```',
  ].join('\n');

  const result = parseReadme(sample);

  assert.equal(result.title, 'Sample Project');
  assert.equal(result.blocks.length, 4);
  assert.deepEqual(result.blocks[2], {
    type: 'list',
    ordered: false,
    items: ['Fast startup', 'Clean output'],
  });
  assert.deepEqual(result.blocks[3], {
    type: 'code',
    language: 'ts',
    content: 'const x = 1;',
  });
});

test('handles empty markdown gracefully', () => {
  const result = parseReadme('');

  assert.equal(result.title, 'README.md');
  assert.deepEqual(result.blocks, []);
  assert.equal(result.stats.lineCount, 0);
  assert.equal(result.stats.wordCount, 0);
});
