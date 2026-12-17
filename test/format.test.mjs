import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import moment from 'moment';
import { load } from './load.mjs';

const { migrateSettings } = load('src/settings.ts');
const { normalizeSyncTag } = load('src/utils/syncTag.ts');
const { transformMemoToMarkdown } = load('src/utils/memoTransformer.ts', { obsidian: { moment } });
const { DailyNoteModifier } = load('src/utils/dailyNoteModifier.ts');
const modifier = new DailyNoteModifier('## Memos');
const date = '2026-09-07';
const timestamp = moment(date + 'T20:08').unix();
const format = (content, options) => transformMemoToMarkdown({ timestamp, content }, options).content;

test('old flat and multi-account settings retain defaults and discard the sync cursor', () => {
  const old = migrateSettings({ apiUrl: 'example', apiToken: 'value', lastSyncByProfile: { p: '9999999999' } });
  assert.equal('lastSyncByProfile' in old, false);
  assert.equal(old.showTimeEmoji, true);
  assert.equal(old.profiles[0].syncTag, '#daily-record');
  assert.equal(old.profiles[0].apiToken, 'value');
  const edited = migrateSettings({ showTimeEmoji: false, profiles: [{}, { syncTag: '随记' }] });
  assert.equal(edited.showTimeEmoji, false);
  assert.deepEqual(edited.profiles.map(p => p.syncTag), ['#daily-record', '#随记']);
  assert.deepEqual(migrateSettings(edited), edited);
});

test('one optional leading #, nested and Unicode tags, no block ID injection', () => {
  assert.equal(normalizeSyncTag('  '), '#daily-record');
  assert.equal(normalizeSyncTag('  项目/记录-1  '), '#项目/记录-1');
  assert.equal(normalizeSyncTag('#memo'), '#memo');
  for (const invalid of ['#', '##wrong', '#123', 'tag ^22', 'one\ntwo', 'a//b', '#a #b']) {
    assert.equal(normalizeSyncTag(invalid), null);
  }
});

test('standard list matches #6 with emoji off, keeps IDs and multiline text', () => {
  assert.equal(format('note'), `- 🌆 20:08 note #daily-record ^${timestamp}`);
  const options = { showTimeEmoji: false, syncTag: '#用户名' };
  assert.equal(format('## 第二条笔记\n- 换行', options), `- 20:08 ## 第二条笔记 #用户名 ^${timestamp}\n  - 换行`);
  assert.equal(format('- [ ] write', options), `- [ ] 20:08 write #用户名 ^${timestamp}`);
  assert.equal(format('line\n- [x] subtask', { ...options, useListCalloutFormat: true }),
    `- 20:08 line - [x] subtask #用户名 ^${timestamp}`);
  assert.match(format('callout', { ...options, useCalloutFormat: true }), /^> \[!warning\] 20:08 /);
});

test('reformatting preserves top-level and nested local checkboxes and CRLF', () => {
  const original = '## Memos\r\n\r\n' + format('- [x]  todo\n- [x] nested').replaceAll('\n', '\r\n') + '\r\n';
  const remote = { [timestamp]: format('- [ ] todo\n- [ ] nested', { showTimeEmoji: false, syncTag: '#work' }) };
  const changed = modifier.plan(original, date, remote, 'smart').content;
  assert.equal(changed, `## Memos\r\n\r\n- [x] 20:08 todo #work ^${timestamp}\r\n  - [x] nested\r\n`);
  assert.equal(modifier.plan(changed, date, remote, 'smart').content, changed);
});

test('callouts round trip as complete blocks and can switch back to a normal list', () => {
  const remote = { [timestamp]: format('one\ntwo', { useCalloutFormat: true }) };
  const original = '## Memos\n\n' + remote[timestamp] + '\n\n## End\n';
  assert.equal(modifier.plan(original, date, remote, 'smart').content, original);
  const updated = modifier.plan(original, date, { [timestamp]: format('list') }, 'smart').content;
  assert.equal(updated, '## Memos\n\n' + format('list') + '\n\n## End\n');
  const cleanup = modifier.plan(original, date, {}, 'force');
  assert.deepEqual(cleanup.deletions, [remote[timestamp]]);
  assert.doesNotMatch(cleanup.content, /warning|one|two/);
});

test('updates and removals preserve free text, unrelated block IDs and fenced examples', () => {
  const extra = ['Paragraph ^123', '- unrelated ^456', '```md', format('code'), '```', ''].join('\n');
  const original = '## Memos\n' + extra + format('real') + '\nmanual text\n## End\n';
  const cleanup = modifier.plan(original, date, {}, 'force');
  assert.equal(cleanup.content, '## Memos\n' + extra + 'manual text\n## End\n');
  assert.deepEqual(cleanup.deletions, [format('real')]);
  const edit = modifier.plan(original, date, { [timestamp]: format('changed') }, 'smart');
  assert.equal(edit.content, original.replace('real', 'changed'));
});

test('headings inside list items cannot split the sync section on the next run', () => {
  const remote = { [timestamp]: format('first\n## Memos\n## Local\n- more') };
  const rendered = modifier.plan('## Memos\n\n## Local\nkeep\n', date, remote, 'smart').content;
  assert.equal(modifier.plan(rendered, date, remote, 'smart').content, rendered);
  assert.equal(modifier.plan(rendered, date, {}, 'force').content, '## Memos\n\n## Local\nkeep\n');
});

test('manual time-like list items with unrelated block IDs never enter the deletion preview', () => {
  const original = '## Memos\n- 09:00 manual #work ^12345\n';
  assert.deepEqual(modifier.plan(original, date, {}, 'force'), { content: original, deletions: [] });
});
