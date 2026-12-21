<div align="center"><a name="readme-top"></a>

# 🗂️ Yet Another Memos Sync

一个优雅且强大的 Obsidian Memos 同步插件，具有表情时间线和智能格式化功能。 📝

**[English](./README.md)** · **简体中文** · [GitHub 仓库][github-repo-link] · [社区插件][community-plugin-link]

[github-repo-link]: https://github.com/exusiaiwei/yet-another-memos-sync
[community-plugin-link]: https://obsidian.md/plugins?search=yet%20another%20memos%20sync

</div>

## 目录

- [🗂️ Yet Another Memos Sync](#️-yet-another-memos-sync)
  - [目录](#目录)
  - [项目介绍](#项目介绍)
  - [核心特性](#核心特性)
  - [安装方法](#安装方法)
  - [配置说明](#配置说明)
  - [使用方法](#使用方法)
  - [视觉格式展示](#视觉格式展示)
  - [开发](#开发)
  - [参与贡献](#参与贡献)
  - [许可证](#许可证)

## 项目介绍

**Yet Another Memos Sync** 是一个功能丰富的 Obsidian 插件，可无缝同步您的 [Memos](https://usememos.com/) 到日记中。受到原始 [obsidian-memos-sync](https://github.com/RyoJerryYu/obsidian-memos-sync) 插件的启发，此版本提供了表情时间线、智能格式化和稳健的同步策略等高级功能。

插件从配置的 Memos 账户单向同步到日记的独立区块。在 Obsidian 中的修改仅保存在本地。

## 核心特性

### 🔄 **智能同步**

- **增量同步**补齐缺失条目，包括补录到过去日期的备忘录。
- **时间限制同步** - 可配置天数限制（默认：30天）控制同步范围
- **删除检测**会在强制同步时显示待清理数量，经确认后删除。
- **自动同步选项** - 启动和定期同步功能

### 🎨 **视觉增强**

- **List Callout 样式** - 增强的 Markdown 列表与表情时间线（推荐）
- **Callout 格式** - 丰富的卡片式展示，便于详细查看
- **标准格式** - 简洁的表情增强 Markdown 列表
- **多行支持** - 正确处理复杂备忘录结构的缩进

### 🌍 **国际化支持**

- **完整的 i18n 支持** - 英文、中文和可扩展的语言系统
- **自动检测** - 自动检测您的 Obsidian 语言偏好
- **一致的界面** - 翻译的设置界面和用户消息

### ⚙️ **灵活配置**

- **API 版本支持**兼容 `/api/v1/memos` 和 `/api/memos`，自动切换时间过滤语法。
- **自定义标题** - 可配置备忘录区块标题用于组织
- **附件处理**会插入附件链接，目前不下载附件文件。
- **日记集成** - 与日记插件无缝集成

## 安装方法

### 社区插件（推荐）

1. 打开 Obsidian 设置 → 社区插件
2. 如果尚未禁用，请禁用安全模式
3. 点击"浏览"并搜索 "Yet Another Memos Sync"
4. 安装并启用插件

### 手动安装

1. 从 [GitHub Releases](https://github.com/exusiaiwei/yet-another-memos-sync/releases) 下载最新版本
2. 将 `main.js`、`manifest.json` 和 `styles.css` 复制到 `<库>/.obsidian/plugins/yet-another-memos-sync/`
3. 重新加载 Obsidian 并在设置 → 社区插件中启用

### 从源码构建

```bash
# 克隆仓库
git clone https://github.com/exusiaiwei/yet-another-memos-sync.git
cd yet-another-memos-sync

# 安装依赖
npm install

# 构建插件
npm run build
```

## 配置说明

### 基础设置

1. 启用**日记**，在日记模板和需要接收记录的已有日记中添加独立标题，例如 `## 📓 Memos`。
2. 打开 **设置 → Yet Another Memos Sync → 账户配置**，选择**添加账户**。填写服务器地址（如 `https://your-memos.com`）和个人访问令牌。每个账户使用不同的标题，标题中的 `#` 数量也要匹配。
3. 每个账户可以填写一个**同步标签**，如 `#memo`、`工作/随记` 或 `#用户名`。留空恢复 `#daily-record`。该设置用于标准列表和 List Callout。
4. 若要生成适合 Thino 等工具读取的时间前缀，关闭两种 Callout 格式和**显示时间 Emoji**。此时列表项形如 `- 20:08 第一条笔记 #memo ^1790078932`。本地时间记录仍保留 Emoji。

**隐私说明**　令牌保存在库中插件目录的 `data.json`，请勿公开该文件。同步时插件向配置的 Memos 服务器发送令牌、分页和时间过滤参数，核验账户并读取备忘录。建议使用 HTTPS。插件不会上传日记内容。同步错误保存在本地，分享日志前请去除敏感信息。

### 视觉样式选择

选择最适合您工作流程的格式：

- **🎨 List Callout 样式**: 增强列表与表情时间线（推荐配合 [List Callouts 插件](https://github.com/mgmeyers/obsidian-list-callouts)）
- **📋 Callout 格式**: 丰富的卡片式展示，便于详细查看
- **📝 标准格式**: 简单的表情增强 Markdown 列表

### 高级配置

<details>
<summary><strong>📝 同步设置</strong></summary>

- **同步天数限制**: 控制同步范围（0 = 无限制，默认：30天）
- **日记备忘录标题**: 自定义备忘录区块标题
- **自动创建日记**: 自动创建缺失的日记文件
- **跳过图片**会排除图片附件。

</details>

<details>
<summary><strong>🔄 自动同步选项</strong></summary>

- **启动同步**: Obsidian 启动时自动同步
- **启动延迟**: 初始同步前的等待时间（默认：5秒）
- **今日已同步则跳过**: 避免同一天重复同步
- **定期同步**: 定期间隔同步（0 = 禁用）

</details>

## 使用方法

点击工具栏按钮执行**智能同步备忘录**，也可以从命令面板选择操作。每次同步都会读取设置范围内的备忘录，从本地时间 N 天前的零点开始。将**同步天数限制**设为 0 可读取所有历史记录。时间跨度越大，网络和内存开销通常越大。

| 命令 | 对日记的影响 |
| --- | --- |
| **增量同步（仅新内容）** | 只补齐缺失条目。启动和定期同步使用这个模式。 |
| **智能同步备忘录** | 补齐缺失条目并更新已有记录。更改标签或 Emoji 设置后，执行此命令即可刷新格式。 |
| **强制同步范围内的备忘录** | 还会检查远端已清空的日期。按账户显示待清理数量，确认后删除，取消则停止后续同步。 |

请将个人笔记写在同步条目之外。智能同步和强制同步会用服务器内容更新条目正文及其缩进行，并保留能匹配到的列表任务勾选状态。若修改了备忘录的创建时间，旧时间戳对应的条目可能保留至下次确认清理。清理会一并移除这些条目上的本地修改。已写入其他日记或账户的内容不会回滚。

## 视觉格式展示

### 🎨 List Callout 样式（推荐）

List Callout 样式创建美观、主题化的备忘录列表，与 [List Callouts 插件](https://github.com/mgmeyers/obsidian-list-callouts) 无缝集成：

```markdown
- 🌅 07:30 晨间咖啡和规划一天的工作
  - 回顾了项目时间线
  - 准备了会议议程
- ☀️ 14:20 下午高效的工作时段
- 🌆 18:30 晚间总结和笔记回顾
- 🌙 22:15 深夜阅读时光
```

与 List Callouts 插件搭配使用，每个时间段都有漂亮的彩色主题

### 📋 时间段映射

插件使用简化的 4 时段表情系统进行直观的时间组织：

| **时间段** | **表情** | **时间范围** | **List Callout 主题** | **描述** |
|-----------|----------|-------------|---------------------|---------|
| 早晨 | 🌅 | 05:00-12:00 | `[!info]` 蓝色 | 宁静的黎明时光 |
| 中午 | ☀️ | 12:00-17:00 | `[!tip]` 绿色 | 充满活力的白天 |
| 傍晚 | 🌆 | 17:00-21:00 | `[!warning]` 橙色 | 温暖的日落 |
| 夜晚 | 🌙 | 21:00-05:00 | `[!note]` 紫色 | 安静的夜晚时光 |

### 🔄 其他格式示例

#### Callout 格式

```markdown
> [!memo] 🌅 07:30 晨间备忘录
> 喝咖啡规划一天 ☕
> - 回顾项目时间线
> - 准备会议议程
```

#### 标准格式

```markdown
- 🌅 07:30 晨间咖啡和规划
- ☀️ 14:20 高效工作时段
- 🌆 18:30 晚间总结
```

## 开发

### 前置要求

- Node.js 24 和 npm

### 开发环境设置

```bash
# 克隆仓库
git clone https://github.com/exusiaiwei/yet-another-memos-sync.git
cd yet-another-memos-sync

# 安装依赖
npm install

# 开发模式（自动重建）
npm run dev

# 生产构建
npm run build

# 运行测试
npm test
```

### Memos 兼容性

已用本地 Memos **0.28.0**、**0.30.0** 和 **26.11.3** 服务端配合模拟的 Obsidian 日记库验证账户认证、时间过滤、补录、格式更新和确认清理。[新版 Memos API](https://github.com/usememos/memos/blob/26.11.3/proto/api/memo_service.proto) 使用 `/api/memos`。接口返回作者和父记录信息时，插件会跳过其他用户的备忘录和评论。

0.28.0 在令牌无效时也可能返回 HTTP 200 和空列表，插件会先核验账户。[Issue #5](https://github.com/exusiaiwei/yet-another-memos-sync/issues/5) 的具体原因仍待确认。若没有新内容，请检查账户是否启用、令牌、同步范围和日记标题，再执行**查看同步错误日志**。同一秒创建的两条备忘录会共用块 ID，插件会停止同步并提示调整时间。

## 参与贡献

我们欢迎社区的贡献！您可以通过以下方式参与：

### 贡献方式

- 🐛 **报告问题** 通过 [GitHub Issues](https://github.com/exusiaiwei/yet-another-memos-sync/issues)
- 💡 **建议功能** 通过 [GitHub Discussions](https://github.com/exusiaiwei/yet-another-memos-sync/discussions)
- 🔀 **提交改进** 的拉取请求
- 📖 **改进文档** 和翻译
- 🌟 **为仓库点星** 表示支持

### 开发指南

1. Fork 仓库
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 开启 Pull Request

## 许可证

插件采用 [MITNC-1.0](LICENSE)。Dynalist 提供的 Obsidian 示例插件仍适用 [0BSD](LICENSE-0BSD)。已发布的旧版本沿用各自发布时的许可。

### 致谢

- 感谢原始 [obsidian-memos-sync](https://github.com/RyoJerryYu/obsidian-memos-sync) 插件的启发
- [Memos](https://usememos.com/) 提供的优秀备忘录平台
- [Obsidian](https://obsidian.md/) 提供的强大笔记平台
- [List Callouts 插件](https://github.com/mgmeyers/obsidian-list-callouts) 提供的漂亮视觉主题

---

<div align="center">

### 💝 支持项目

如果这个插件对您有帮助，请考虑：

- ⭐ **为仓库点星** 表示支持
- 🐛 **报告问题** 帮助改进插件
- 🔀 **贡献代码** 或文档
- 💬 **分享反馈** 和建议

*用 ❤️ 为 Obsidian 社区制作*

</div>

## 本地时间记录

在 **本地时间记录 → 时间记录标题** 中填写一个与所有 Memos 同步标题不同的标题，默认留空。使用前请启用并配置 Obsidian 核心插件 **日记**。

执行 **添加时间记录**，输入内容后选择 **添加并打开**，或按 Ctrl/Cmd + Enter。插件会添加带本地时间 emoji 和 `HH:mm` 的列表项，打开日记并将光标定位到记录末尾。普通回车换行，后续行自动缩进。取消或空内容不会写入。

时间和所属日期以打开对话框的时刻为准，跨午夜也保持一致。日记不存在时按日记模板创建，目标标题不存在时自动新增二级标题。此手动命令会创建缺失日记，不受自动同步的“创建缺失的日记文件”选项影响。记录仅保存在本地，无需 Memos 账户，独立区域会在同步时保留。随后可手动启动 Text Block Timer；也可使用 List Callouts 美化，两者均非必需依赖。
