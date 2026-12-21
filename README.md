<div align="center"><a name="readme-top"></a>

# 🗂️ Yet Another Memos Sync

An enhanced Obsidian plugin for synchronizing Memos with daily notes, featuring emoji timeline and intelligent formatting. 📝

**English** · [简体中文](./README.zh-CN.md) · [GitHub Repository][github-repo-link] · [Community Plugin][community-plugin-link]

[github-repo-link]: https://github.com/exusiaiwei/yet-another-memos-sync
[community-plugin-link]: https://obsidian.md/plugins?search=yet%20another%20memos%20sync

</div>

## Table of Contents

- [🗂️ Yet Another Memos Sync](#️-yet-another-memos-sync)
  - [Table of Contents](#table-of-contents)
  - [Background](#background)
  - [Features](#features)
  - [Installation](#installation)
  - [Configuration](#configuration)
  - [Usage](#usage)
  - [Visual Formats](#visual-formats)
  - [Development](#development)
  - [Contributing](#contributing)
  - [License](#license)

## Background

**Yet Another Memos Sync** is an enhanced Obsidian plugin that seamlessly synchronizes your [Memos](https://usememos.com/) with daily notes. Inspired by the original [obsidian-memos-sync](https://github.com/RyoJerryYu/obsidian-memos-sync) plugin, this version offers advanced features including emoji timeline, intelligent formatting, and robust synchronization strategies.

Sync is one-way from a configured Memos account into a dedicated daily-note section. Edits in Obsidian stay local.

## Features

### 🔄 **Smart Synchronization**

- **Incremental sync** adds missing entries, including backdated memos.
- **Time-limited sync** - Configurable day limits (default: 30 days) to control sync scope
- **Deletion detection** lets you review the number of missing entries before force sync removes them.
- **Auto-sync options** - Startup and periodic synchronization capabilities

### 🎨 **Visual Enhancements**

- **List Callout Style** - Enhanced Markdown lists with emoji timeline (recommended)
- **Callout Format** - Rich card-style presentation for detailed viewing
- **Standard Format** - Clean Markdown lists with emoji enhancements
- **Multi-line support** - Proper indentation handling for complex memo structures

### 🌍 **Internationalization**

- **Full i18n support** - English, Chinese, and extensible language system
- **Auto-detection** - Automatically detects your Obsidian language preference
- **Consistent UI** - Translated settings interface and user messages

### ⚙️ **Flexible Configuration**

- **API support** covers `/api/v1/memos` and `/api/memos` with automatic time-filter fallback.
- **Custom headers** - Configurable memo section headers for organization
- **Attachment links** are included unless filtered out. YAMS does not download the files.
- **Daily note integration** - Seamless integration with Daily Notes plugin

## Installation

### Community Plugins (Recommended)

1. Open Obsidian Settings → Community plugins
2. Disable Safe mode if not already disabled
3. Click "Browse" and search for "Yet Another Memos Sync"
4. Install and enable the plugin

### Manual Installation

1. Download the latest release from [GitHub Releases](https://github.com/exusiaiwei/yet-another-memos-sync/releases)
2. Copy `main.js`, `manifest.json` and `styles.css` to `<vault>/.obsidian/plugins/yet-another-memos-sync/`
3. Reload Obsidian and enable the plugin in Settings → Community Plugins

### Build from Source

```bash
# Clone the repository
git clone https://github.com/exusiaiwei/yet-another-memos-sync.git
cd yet-another-memos-sync

# Install dependencies
npm install

# Build the plugin
npm run build
```

## Configuration

### Basic Setup

1. Enable **Daily notes** and include a unique heading such as `## 📓 Memos` in the daily-note template and any existing notes that will receive memos.
2. In **Settings → Yet Another Memos Sync → Profiles**, select **Add profile**. Enter the server URL (e.g. `https://your-memos.com`) and a personal access token. Use a separate heading for each account, including the correct number of `#` characters.
3. Set **Sync tag** to one tag such as `#memo`, `work/notes` or `#随记`. Blank restores `#daily-record`. This applies to standard lists and List Callouts.
4. To get a plain timestamp for tools such as Thino, disable both callout formats and **Show time emoji**. For example, a list entry will look like `- 20:08 Note #memo ^1790078932`. Local time records keep their emoji.

**Privacy.** YAMS stores the token in the plugin's `data.json` in your vault. Keep that file private. Sync sends the token, pagination and time filters to the configured Memos server to verify the account and read memos. Use HTTPS. YAMS does not upload note contents. Sync errors are logged locally. Remove sensitive details before sharing logs.

### Visual Style Selection

Choose one format that best suits your workflow:

- **🎨 List Callout Style**: Enhanced lists with emoji timeline (recommended with [List Callouts plugin](https://github.com/mgmeyers/obsidian-list-callouts))
- **📋 Callout Format**: Rich card-style presentation for detailed viewing
- **📝 Standard Format**: Simple emoji-enhanced Markdown lists

### Advanced Configuration

<details>
<summary><strong>📝 Sync Settings</strong></summary>

- **Sync Days Limit**: Control sync scope (0 = unlimited, default: 30 days)
- **Daily Note Headers**: Customize memo section titles
- **Auto-create Notes**: Automatically create missing daily note files
- **Skip Images** omits image attachments from synced entries.

</details>

<details>
<summary><strong>🔄 Auto-Sync Options</strong></summary>

- **Startup Sync**: Automatically sync when Obsidian starts
- **Startup Delay**: Wait time before initial sync (default: 5 seconds)
- **Skip if Synced Today**: Avoid duplicate syncs on the same day
- **Periodic Sync**: Regular interval syncing (0 = disabled)

</details>

## Usage

Use the ribbon button for **Smart sync memos**, or select a command from the command palette. Each run reads the configured range, starting at local midnight N days ago. Set **Sync Days Limit** to 0 for all history. A larger range increases network and memory use.

| Command | What changes in Obsidian |
| --- | --- |
| **Incremental sync (new only)** | Adds missing entries. Startup and periodic sync use this mode. |
| **Smart sync memos** | Adds missing entries and refreshes existing ones, including formatting. Use this after changing a tag or the emoji setting. |
| **Force sync within date range** | Also checks days missing from the response. Before removing entries it asks for confirmation per profile. Cancel stops the remaining sync. |

Keep personal notes outside generated entries. Smart and force sync replace their text and indented continuation lines with the server copy, preserving matching list task states. If you change a memo's creation time, its old timestamp can remain until a confirmed cleanup. A cleanup removes local edits to those entries too. Completed writes to other notes or profiles are not rolled back.

## Visual Formats

### 🎨 List Callout Style (Recommended)

The List Callout style creates beautiful, themed memo lists that integrate seamlessly with the [List Callouts plugin](https://github.com/mgmeyers/obsidian-list-callouts):

```markdown
- 🌅 07:30 Morning coffee and planning the day
  - Reviewed project timeline
  - Prepared meeting agenda
- ☀️ 14:20 Productive afternoon work session
- 🌆 18:30 Evening wrap-up and notes review
- 🌙 22:15 Late night reading session
```

*When paired with List Callouts plugin, each time period gets beautiful colored themes*

### 📋 Time Period Mapping

The plugin uses a simplified 4-period emoji system for intuitive time organization:

| **Period** | **Emoji** | **Time Range** | **List Callout Theme** | **Description** |
|------------|-----------|----------------|------------------------|-----------------|
| Early Morning | 🌅 | 05:00-12:00 | `[!info]` Blue | Peaceful dawn hours |
| Noon | ☀️ | 12:00-17:00 | `[!tip]` Green | Energetic daytime |
| Evening | 🌆 | 17:00-21:00 | `[!warning]` Orange | Warm sunset |
| Night | 🌙 | 21:00-05:00 | `[!note]` Purple | Quiet nighttime |

### 🔄 Other Format Examples

#### Callout Format

```markdown
> [!memo] 🌅 07:30 Morning Memo
> Planning the day with coffee ☕
> - Review project timeline
> - Prepare meeting agenda
```

#### Standard Format

```markdown
- 🌅 07:30 Morning coffee and planning
- ☀️ 14:20 Productive work session
- 🌆 18:30 Evening wrap-up
```

## Development

### Prerequisites

- Node.js 24 and npm

### Development Setup

```bash
# Clone the repository
git clone https://github.com/exusiaiwei/yet-another-memos-sync.git
cd yet-another-memos-sync

# Install dependencies
npm install

# Development mode with auto-rebuild
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

### Memos compatibility

Tested with local Memos **0.28.0**, **0.30.0** and **26.11.3** servers and a simulated Obsidian vault. Checks covered authentication, time filters, backdated entries, formatting and confirmed removal. The newer [Memos API](https://github.com/usememos/memos/blob/26.11.3/proto/api/memo_service.proto) uses `/api/memos`. YAMS skips replies and other creators' memos when identified by the API.

On 0.28.0, an invalid token can return an empty list with HTTP 200. YAMS checks the account first. The exact cause of [issue #5](https://github.com/exusiaiwei/yet-another-memos-sync/issues/5) is unconfirmed. If nothing appears, check the enabled profile, token, date range and exact heading. **View sync error log** shows recent errors. Two memos created in the same second share a block ID, so sync stops and asks you to adjust a timestamp.

## Contributing

We welcome contributions from the community! Here's how you can help:

### Ways to Contribute

- 🐛 **Report bugs** via [GitHub Issues](https://github.com/exusiaiwei/yet-another-memos-sync/issues)
- 💡 **Suggest features** through [GitHub Discussions](https://github.com/exusiaiwei/yet-another-memos-sync/discussions)
- 🔀 **Submit pull requests** for improvements
- 📖 **Improve documentation** and translations
- 🌟 **Star the repository** to show your support

### Development Guidelines

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

The plugin uses [MITNC-1.0](LICENSE). The original Obsidian sample plugin by Dynalist remains under [0BSD](LICENSE-0BSD). Earlier releases retain their original terms.

### Acknowledgments

- Thanks to the original [obsidian-memos-sync](https://github.com/RyoJerryYu/obsidian-memos-sync) plugin for inspiration
- [Memos](https://usememos.com/) for the excellent memo platform
- [Obsidian](https://obsidian.md/) for the powerful note-taking platform
- [List Callouts plugin](https://github.com/mgmeyers/obsidian-list-callouts) for beautiful visual themes

---

<div align="center">

### 💝 Support

If this plugin helps you, consider:

- ⭐ **Star this repository**
- 🐛 **Report issues** to help improve
- 🔀 **Contribute code** or documentation
- 💬 **Share feedback** and suggestions

*Made with ❤️ for the Obsidian community*

</div>

## Local time records

Set **Local time records → Time record heading** to a title distinct from every Memos sync heading. This setting is blank by default. Enable and configure Obsidian’s **Daily notes** core plugin first.

Run **Add time record**, enter text, then select **Add and open** (or press Ctrl/Cmd + Enter). The command adds a list item with a local-time emoji and `HH:mm`, opens the daily note, and places the cursor at the end of the record. Enter inserts a newline; continuation lines are indented. Empty input and cancellation do not write anything.

The timestamp and destination date are captured when the dialog opens, including across midnight. Missing daily notes are created using the daily-note template, and a missing destination is added as a level-2 heading. This explicit command creates the note regardless of the automatic sync “Create missing daily notes” setting. Records stay local and require no Memos account. Their separate section is preserved by sync. You can then start Text Block Timer manually; List Callouts styling is optional. Neither plugin is required.
