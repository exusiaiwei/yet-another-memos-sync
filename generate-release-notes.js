#!/usr/bin/env node

/**
 * Extract release notes from CHANGELOG.md for a specific version
 */

const fs = require('fs');
const path = require('path');

function extractReleaseNotes(version, language = 'en') {
  const changelogFile = language === 'zh' ? 'CHANGELOG.zh-CN.md' : 'CHANGELOG.md';
  const changelogPath = path.join(__dirname, changelogFile);

  if (!fs.existsSync(changelogPath)) {
    console.error(`${changelogFile} not found`);
    process.exit(1);
  }

  const content = fs.readFileSync(changelogPath, 'utf-8');
  const lines = content.split('\n');

  // Find the version section
  const versionPattern = new RegExp(`^## \\[${version.replace(/\./g, '\\.')}\\]`);
  let startIndex = -1;
  let endIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (versionPattern.test(lines[i])) {
      startIndex = i;
      break;
    }
  }

  if (startIndex === -1) {
    console.error(`Version ${version} not found in ${changelogFile}`);
    process.exit(1);
  }

  // Find the end of this version section (next ## or end of file)
  for (let i = startIndex + 1; i < lines.length; i++) {
    if (lines[i].startsWith('## [')) {
      endIndex = i;
      break;
    }
  }

  if (endIndex === -1) {
    endIndex = lines.length;
  }  // Extract the content between version headers
  const versionContent = lines.slice(startIndex + 1, endIndex)
    .join('\n')
    .trim();

  return versionContent;
}

function generateReleaseNotes(version, changelogContentEn, changelogContentZh) {
  const { minAppVersion } = require('./manifest.json');
  const template = `## 🎉 What's New in ${version}

${changelogContentEn}

---

## 🎉 ${version} 版本新功能

${changelogContentZh}

---

**Manual installation / 手动安装**
1. Download / 下载 \`main.js\`, \`manifest.json\`, \`styles.css\`
2. Copy the three files to / 将三个文件复制到 \`<vault>/.obsidian/plugins/yet-another-memos-sync/\`
3. Enable YAMS in **Settings → Community plugins** / 在**设置 → 社区插件**中启用 YAMS

**Requirements / 系统要求**
- Obsidian v${minAppVersion} or higher / Obsidian v${minAppVersion} 或更高版本
- Sync requires a Memos server. Local time records work offline. / 同步需要 Memos 服务器，本地时间记录可离线使用。

**Links / 相关链接**
- 📖 [Documentation / 文档](https://github.com/exusiaiwei/yet-another-memos-sync#readme)
- 🐛 [Report Issues / 报告问题](https://github.com/exusiaiwei/yet-another-memos-sync/issues)
- 💡 [Feature Requests / 功能建议](https://github.com/exusiaiwei/yet-another-memos-sync/discussions)`;

  return template;
}

// Get version from command line argument or package.json
const version = process.argv[2] || require('./package.json').version;

try {
  const changelogContentEn = extractReleaseNotes(version, 'en');
  const changelogContentZh = extractReleaseNotes(version, 'zh');
  const releaseNotes = generateReleaseNotes(version, changelogContentEn, changelogContentZh);

  // Write to release_notes.md
  fs.writeFileSync('release_notes.md', releaseNotes, 'utf-8');
  console.log(`Bilingual release notes generated for version ${version}`);
} catch (error) {
  console.error('Error generating release notes:', error.message);
  process.exit(1);
}
