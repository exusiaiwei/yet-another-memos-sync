import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import moment from 'moment';
import { load } from './load.mjs';

const { migrateSettings } = load('src/settings.ts');
const { parseTagFilterInput, extractMemoTags, matchesTagFilter } = load('src/utils/tagFilter.ts');
const today = moment().startOf('day');
const day = (offset = 0) => today.clone().add(offset, 'days');
const date = offset => day(offset).format('YYYY-MM-DD');
const memo = (offset, content = 'remote') => ({
  content, creator: 'users/me', createTime: day(offset).toISOString(),
});
const reply = (json, status = 200) => ({ status, json });
const account = reply({ user: { name: 'users/me' } });
const page = (memos, nextPageToken = '') => reply({ memos, nextPageToken });
const header = '## Memos\n\n';
const prior = offset => `- 🌙 00:00 old #daily-record ^${day(offset).unix()}`;
const profile = {
  id: 'one', name: 'P1', enabled: true, apiToken: 'test-token', apiUrl: 'https://example.test/notes/',
  dailyMemoHeader: '## Memos', syncDaysLimit: 2,
};

class TFile {
  extension = 'md';
  constructor(basename, content) { Object.assign(this, { basename, content }); }
}

function fixture(responses, options = {}) {
  const calls = [], writes = [], files = {}, confirmations = [];
  const settings = migrateSettings({ profiles: [{ ...profile }], ...options });
  const put = (offset, content) => files[date(offset)] = new TFile(date(offset), content);
  const api = {
    moment, TFile,
    requestUrl: async ({ url, headers, method }) => {
      const parsed = new URL(url);
      calls.push({ path: parsed.pathname, query: parsed.searchParams, method, auth: headers.Authorization });
      return typeof responses === 'function' ? responses(calls.length) : responses.shift();
    },
  };
  const notes = {
    appHasDailyNotesPluginLoaded: () => true,
    getAllDailyNotes: () => ({ ...files }),
    getDailyNote: (d, index) => index[d.format('YYYY-MM-DD')],
    getDateFromFile: f => moment(f.basename),
    createDailyNote: async d => put(d.diff(today, 'days'), header),
  };
  const state = {
    marked: 0,
    markSyncedToday: async () => { state.marked++; },
    confirmDeletions: async (name, count) => { confirmations.push([name, count]); return false; },
  };
  const vault = {
    cachedRead: async f => f.content,
    process: async (f, update) => { f.content = update(f.content); writes.push(f.basename); },
  };
  const { DailyNoteManager } = load('src/services/dailyNoteManager.ts', {
    obsidian: api, 'obsidian-daily-notes-interface': notes,
  });
  const manager = new DailyNoteManager({ vault }, settings, state);
  const sync = (mode = 'smart') => manager.syncAll(mode);
  return { calls, files, put, state, sync, manager, writes, confirmations, settings, vault };
}

test('0.28 rejects timestamp CEL, falls back to seconds, includes midnight and keeps filter across pages', async () => {
  const first = day(-2).unix();
  const f = fixture([account, reply({}, 400), page([memo(1)], 'next'), page([memo(-2), memo(-3)])]);
  await f.sync();
  assert.equal(f.calls[1].query.get('filter'), `created_ts >= timestamp(${first})`);
  assert.equal(f.calls[2].query.get('filter'), `created_ts >= ${first}`);
  assert.equal(f.calls[3].query.get('filter'), `created_ts >= ${first}`);
  assert.equal(f.calls[3].query.get('pageToken'), 'next');
  assert.ok(f.calls.every(c => c.auth === 'Bearer test-token'));
  assert.deepEqual(f.writes, [date(1), date(-2)]);
});

test('fallback without CEL still applies the date limit locally', async () => {
  const f = fixture([account, reply({}, 400), reply({}, 400), page([memo(-3), memo(-1)])]);
  await f.sync();
  assert.equal(f.calls[3].query.has('filter'), false);
  assert.deepEqual(f.writes, [date(-1)]);
});

test('current server returns 410 on v1, restricts results to own top-level memos', async () => {
  const f = fixture([reply({}, 410), account, page([
    memo(0), { ...memo(-1), creator: 'users/other' }, { ...memo(1), parent: 'memos/abc' },
  ])]);
  await f.sync();
  assert.deepEqual(f.calls.map(c => c.path), ['/notes/api/v1/auth/me', '/notes/api/auth/me', '/notes/api/memos']);
  assert.deepEqual(f.writes, [date(0)]);
});

test('future creation times do not hide backdated memos or edits, repeat sync avoids writes', async () => {
  const data = [memo(5), memo(0), memo(-1)];
  const f = fixture([account, page([memo(5)]), account, page(data), account, page(data), account, page([memo(0, 'edited')])]);
  await f.sync();
  await f.sync('incremental');
  assert.deepEqual(f.writes, [date(5), date(0), date(-1)]);
  assert.equal((await f.sync()).changed, 0);
  await f.sync();
  assert.match(f.files[date(0)].content, /edited/);
  assert.equal(f.writes.length, 4);
  assert.equal(f.state.marked, 4);
});

test('smart sync keeps absent records and manual text on a partially deleted day', async () => {
  const f = fixture([account, page([memo(0)])]);
  const stale = `- 00:01 stale #memo ^${day(0).unix() + 60}`;
  const file = f.put(0, header + prior(0) + '\n' + stale + '\nmanual\n');
  await f.sync();
  assert.ok(file.content.includes(stale + '\nmanual\n'));
  assert.match(file.content, /remote/);
  assert.deepEqual(f.confirmations, []);
});

test('a fully removed day requires explicit force confirmation, respects cutoff and live edits', async () => {
  const f = fixture([account, page([]), account, page([]), account, page([])]);
  const original = header + prior(-2) + '\nmanual ^123\n';
  const file = f.put(-2, original);
  f.put(-3, header + prior(-3) + '\n');
  f.put(-1, 'No heading here\n');
  await f.sync();
  assert.equal(await f.sync('force'), null);
  assert.deepEqual(f.confirmations, [['P1', 1]]);
  assert.equal(file.content, original);
  assert.equal(f.state.marked, 1);
  f.state.confirmDeletions = async () => { file.content += 'new local edit\n'; return true; };
  await f.sync('force');
  assert.equal(file.content, header + 'manual ^123\nnew local edit\n');
  assert.deepEqual(f.writes, [date(-2)]);
});

test('confirmation cannot remove entries that changed in the meantime', async () => {
  const f = fixture([account, page([])]);
  const file = f.put(0, header + prior(0));
  f.state.confirmDeletions = async () => { file.content = file.content.replace('old', 'edited'); return true; };
  await assert.rejects(f.sync('force'), /changed during sync/);
  assert.match(file.content, /edited/);
  assert.equal(f.state.marked, 0);
});

for (const [label, responses, error] of [
  ['bad token', [reply({}, 401)], /401/],
  ['invalid authentication request', [reply({}, 400)], /token/],
  ['missing account', [reply({})], /token/],
  ['non-list response', [account, reply({})], /Unexpected/],
  ['invalid page token', [account, reply({ memos: [], nextPageToken: 0 })], /Unexpected/],
  ['unparseable date', [account, page([{ content: 'no date' }])], /Unexpected/],
  ['invalid content', [account, page([memo(0, {})])], /Unexpected/],
  ['invalid parent', [account, page([{ ...memo(0), parent: {} }])], /Unexpected/],
  ['duplicate timestamp', [account, page([memo(0), memo(0, 'collision')])], /share a second/],
  ['later page rejection', [account, page([memo(1)], 'next'), reply({}, 400)], /400/],
  ['token loop', [account, page([memo(1)], 'next'), page([], 'next')], /all pages/],
  ['page limit', n => n === 1 ? account : page([], String(n)), /all pages/],
]) {
  test(label + ' aborts before force sync can write or report success', async () => {
    const f = fixture(responses);
    f.put(0, header + prior(0));
    await assert.rejects(f.sync('force'), error);
    assert.deepEqual(f.writes, []);
    assert.deepEqual(f.confirmations, []);
    assert.equal(f.state.marked, 0);
  });
}

test('missing or duplicate headings and failed writes cannot mark a sync successful', async () => {
  const f = fixture([account, page([memo(0)]), account, page([memo(0)]), account, page([memo(0)])]);
  const file = f.put(0, '## Other\n');
  await assert.rejects(f.sync(), /heading/);
  file.content = header + header;
  await assert.rejects(f.sync(), /heading/);
  file.content = header;
  f.vault.process = async () => { throw new Error('disk full'); };
  await assert.rejects(f.sync(), /disk full/);
  assert.equal(f.state.marked, 0);
});

test('no account and two profiles sharing a heading fail before any requests', async () => {
  const f = fixture([], { profiles: [] });
  await assert.rejects(f.sync(), /Enable a profile/);
  f.settings.profiles = [{ ...profile }, { ...profile, id: 'two' }];
  await assert.rejects(f.sync(), /distinct/);
  assert.deepEqual(f.calls, []);
});

test('profile tags are independent and each section survives the other sync', async () => {
  const f = fixture([account, page([memo(0)]), account, page([memo(0)])], {
    showTimeEmoji: false,
    profiles: [profile, { ...profile, id: 'two', dailyMemoHeader: '## Other', syncTag: '工作' }],
  });
  const file = f.put(0, header + '## Other\n');
  await f.sync();
  assert.ok(file.content.includes('- 00:00 remote #daily-record ^'));
  assert.ok(file.content.includes('- 00:00 remote #工作 ^'));
  assert.equal(f.state.marked, 1);
});

test('disabled creation reports skipped files, unloading during the fetch prevents writes', async () => {
  const f = fixture([account, page([memo(0)]), account, page([memo(0)])], { createMissingDailyNotes: false });
  assert.equal((await f.sync()).skipped, 1);
  f.settings.createMissingDailyNotes = true;
  const pending = f.sync();
  f.manager.stop();
  assert.equal(await pending, null);
  assert.equal(f.writes.length, 0);
});

test('parseTagFilterInput normalizes, deduplicates case-insensitively and reports invalid tags', () => {
  const result = parseTagFilterInput(' #Work, work, #dev/api\n工作，123, bad tag, ');
  assert.deepEqual(result.tags, ['Work', 'dev/api', '工作']);
  assert.deepEqual(result.invalid, ['123', 'bad tag']);
});

test('extractMemoTags prefers memo.tags and falls back to content ignoring code and URL anchors', () => {
  assert.deepEqual(
    extractMemoTags({ content: '#ignored', tags: ['#Work', 'dev/api', ''] }),
    ['Work', 'dev/api'],
  );
  assert.deepEqual(
    extractMemoTags({
      content: 'Note #Work and #工作/笔记\nSee https://example.com#anchor and `#inline`\n```\n#code\n```\nYear #2026 #dev/api',
    }),
    ['Work', '工作/笔记', 'dev/api'],
  );
});

test('matchesTagFilter supports none, include, exclude, sub-tags, case-insensitivity and empty lists', () => {
  const workSub = { content: '#Work/Meeting standup' };
  const life = { content: '#life dinner' };
  const untagged = { content: 'plain note' };

  assert.equal(matchesTagFilter(untagged), true);
  assert.equal(matchesTagFilter(untagged, { mode: 'none', tags: ['work'] }), true);
  assert.equal(matchesTagFilter(untagged, { mode: 'include', tags: [] }), true);
  assert.equal(matchesTagFilter(untagged, { mode: 'exclude', tags: [] }), true);

  const includeWork = { mode: 'include', tags: ['work'] };
  assert.equal(matchesTagFilter(workSub, includeWork), true);
  assert.equal(matchesTagFilter(life, includeWork), false);
  assert.equal(matchesTagFilter(untagged, includeWork), false);

  const excludeWork = { mode: 'exclude', tags: ['WORK'] };
  assert.equal(matchesTagFilter(workSub, excludeWork), false);
  assert.equal(matchesTagFilter(life, excludeWork), true);
  assert.equal(matchesTagFilter(untagged, excludeWork), true);
});

test('migrateSettings defaults tagFilterMode and tagFilterTags for legacy profiles', () => {
  const migrated = migrateSettings({ profiles: [{ ...profile }] });
  assert.equal(migrated.profiles[0].tagFilterMode, 'none');
  assert.deepEqual(migrated.profiles[0].tagFilterTags, []);

  const invalid = migrateSettings({
    profiles: [{ ...profile, tagFilterMode: 'bogus', tagFilterTags: ['#Work', 'work', '123', 42] }],
  });
  assert.equal(invalid.profiles[0].tagFilterMode, 'none');
  assert.deepEqual(invalid.profiles[0].tagFilterTags, ['Work']);
});

test('whitelist profile syncs only matching memos including sub-tags', async () => {
  const f = fixture([account, page([
    { ...memo(0, 'standup #work/meeting'), createTime: day(0).add(1, 'minutes').toISOString() },
    { ...memo(0, 'lunch #life'), createTime: day(0).add(2, 'minutes').toISOString() },
    { ...memo(0, 'plain note'), createTime: day(0).add(3, 'minutes').toISOString() },
  ])], {
    profiles: [{ ...profile, tagFilterMode: 'include', tagFilterTags: ['work'] }],
  });
  const file = f.put(0, header);
  await f.sync();
  assert.match(file.content, /standup #work\/meeting/);
  assert.doesNotMatch(file.content, /lunch #life/);
  assert.doesNotMatch(file.content, /plain note/);
});

test('blacklist profile excludes matching memos and keeps untagged notes', async () => {
  const f = fixture([account, page([
    { ...memo(0, 'secret'), tags: ['private/notes'], createTime: day(0).add(1, 'minutes').toISOString() },
    { ...memo(0, 'public note'), createTime: day(0).add(2, 'minutes').toISOString() },
    { ...memo(0, 'hobby #life'), createTime: day(0).add(3, 'minutes').toISOString() },
  ])], {
    profiles: [{ ...profile, tagFilterMode: 'exclude', tagFilterTags: ['private'] }],
  });
  const file = f.put(0, header);
  await f.sync();
  assert.doesNotMatch(file.content, /secret/);
  assert.match(file.content, /public note/);
  assert.match(file.content, /hobby #life/);
});

test('two profiles on the same server split memos by tag into distinct headings', async () => {
  const memos = [
    { ...memo(0, 'sprint #work'), createTime: day(0).add(1, 'minutes').toISOString() },
    { ...memo(0, 'dinner #life'), createTime: day(0).add(2, 'minutes').toISOString() },
    { ...memo(0, 'random thought'), createTime: day(0).add(3, 'minutes').toISOString() },
  ];
  const f = fixture([account, page(memos), account, page(memos)], {
    profiles: [
      { ...profile, id: 'work', name: 'Work', dailyMemoHeader: '## Work', tagFilterMode: 'include', tagFilterTags: ['work'] },
      { ...profile, id: 'life', name: 'Life', dailyMemoHeader: '## Life', tagFilterMode: 'exclude', tagFilterTags: ['work'] },
    ],
  });
  const file = f.put(0, '## Work\n\n## Life\n');
  await f.sync();
  const [workSection, lifeSection] = file.content.split('## Life');
  assert.match(workSection, /sprint #work/);
  assert.doesNotMatch(workSection, /dinner #life/);
  assert.doesNotMatch(workSection, /random thought/);
  assert.doesNotMatch(lifeSection, /sprint #work/);
  assert.match(lifeSection, /dinner #life/);
  assert.match(lifeSection, /random thought/);
});
