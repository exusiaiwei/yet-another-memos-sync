import { Translations } from './index';

export const zhCnTranslations: Translations = {
  TIMELINE_TITLE: "本地时间记录",
  TIMELINE_HEADER_NAME: "时间记录标题",
  TIMELINE_HEADER_DESC: "默认留空。记录写入今天日记的独立二级标题下。填写标题文字即可，也可带 ##；不能与任何 Memos 同步标题重名。",
  TIMELINE_ADD: "添加时间记录",
  TIMELINE_SUBMIT: "添加并打开",
  TIMELINE_INPUT_HINT: "输入记录，Ctrl/Cmd + Enter 保存并打开，回车换行。时间以打开此对话框的时刻为准。",
  TIMELINE_CONFIGURE: "请先在插件设置中填写非空、单行的时间记录标题。",
  TIMELINE_CONFLICT: "时间记录标题不能与任何 Memos 同步标题重名。",
  TIMELINE_DAILY_NOTES: "请先启用并配置日记插件，再添加时间记录。",
  TIMELINE_FAILED: "无法添加或打开时间记录",
  TIMELINE_DUPLICATE: "发现多个同名二级标题，请保留一个目标标题后重试。",

  // Plugin info
  PLUGIN_NAME: '又一个 Memos 同步插件',
  PLUGIN_DESCRIPTION: '同步 Memos 到日记并添加时间表情符号',

  // Settings interface
  SETTINGS_TITLE: '又一个 Memos 同步插件设置',
  API_CONFIG_TITLE: 'API 配置',
  SYNC_CONFIG_TITLE: '同步设置',
  AUTO_SYNC_TITLE: '自动同步',

  // API settings
  API_URL_NAME: 'Memos API URL',
  API_URL_DESC: '您的 Memos 服务器地址',
  API_TOKEN_NAME: 'API 令牌',
  API_TOKEN_DESC: '您的 Memos API 访问令牌',
  API_VERSION_NAME: 'API 版本',
  API_VERSION_DESC: '选择您的 Memos 服务器版本',

  // Profiles
  PROFILES_TITLE: '账户配置',
  PROFILES_DESC: '每个账户对应一个 Memos 实例（或同一实例下的不同用户），各自写入独立的日记 section。可以添加多个账户把多名成员的内容同步到同一个库。',
  PROFILE_NAME_LABEL: '账户名称',
  PROFILE_NAME_DESC: '显示名称，也会出现在同步日志中',
  PROFILE_ENABLED_LABEL: '启用',
  PROFILE_DISABLED_LABEL: '已禁用',
  PROFILE_NO_URL: '未配置 URL',
  PROFILE_ADD_TITLE: '添加账户',
  PROFILE_EDIT_TITLE: '编辑账户',
  PROFILE_SAVE: '保存',
  ADD_PROFILE: '添加账户',
  REMOVE_PROFILE: '删除',
  REMOVE_PROFILE_CONFIRM: '确定删除该账户？已同步到库里的内容不会被清除。',
  NO_PROFILES_HINT: '还没有账户配置 — 点击"添加账户"来配置第一个 Memos 账户。',

  // Sync settings
  SYNC_TAG_NAME: '同步标签',
  SYNC_TAG_DESC: '用于此账户的列表记录，留空使用 #daily-record。',
  INVALID_TAG: '请填写一个标签，例如 #随记 或 #工作/笔记。不能包含空格或只用数字。',
  INVALID_DAYS: '请填写非负整数天数，0 表示不限。',
  SHOW_TIME_EMOJI_NAME: '显示时间 Emoji',
  SHOW_TIME_EMOJI_DESC: '关闭后，标准列表记录以 HH:mm 开头。不影响本地时间记录。',
  AUTH_ERROR: '请检查 Memos API 令牌和账户权限。',
  INVALID_RESPONSE: 'Memos 响应异常，请检查服务器地址和 API 版本。',
  DUPLICATE_TIMESTAMP: '{date} 有多条备忘录的创建时间精确到秒后相同，请调整时间再同步。',
  INCOMPLETE_PAGES: '未能获取全部分页，请缩小同步天数范围后重试。',
  PROFILE_REQUIRED: '请启用账户，并为每个已启用的账户填写服务器地址和 API 令牌。',
  PROFILE_HEADER_ERROR: '每个已启用的账户都需要独立的非空标题。',
  SYNC_DAILY_NOTES: '请检查日记插件是否启用，日记文件夹和模板是否可用。',
  SECTION_ERROR: '请检查 {date} 的日记，确保只有一个“{header}”标题且备忘录块 ID 不重复。',
  CONFIRM_DELETIONS: '“{profile}”有 {count} 条本地记录未出现在服务器结果中。要删除这些记录及其本地修改吗？取消将停止同步。',
  DELETIONS_CHANGED: '待删除的记录在同步期间发生变化，请检查日记后重试。',
  SYNC_CANCELLED: '同步已停止。',
  SYNC_SKIPPED: '已跳过 {count} 篇缺失的日记。自动创建功能已关闭。',
  SYNC_UNCHANGED: '同步范围内没有需要更新的内容。',
  DAILY_HEADER_NAME: '日记备忘录标题',
  DAILY_HEADER_DESC: '在日记中显示备忘录的标题',
  ATTACHMENT_FOLDER_NAME: '附件存储文件夹',
  ATTACHMENT_FOLDER_DESC: '预留设置。目前同步只插入附件链接。',
  CREATE_MISSING_NOTES_NAME: '创建缺失的日记文件',
  CREATE_MISSING_NOTES_DESC: '如果日记文件不存在，自动创建它们',
  USE_CALLOUT_FORMAT_NAME: '使用 Callout 格式',
  USE_CALLOUT_FORMAT_DESC: '将备忘录显示为带时间主题色彩的精美卡片',
  USE_LIST_CALLOUT_FORMAT_NAME: '使用 List Callout 样式',
  USE_LIST_CALLOUT_FORMAT_DESC: '保持标准 Markdown 列表格式，建议安装 List Callouts 插件以获得增强的视觉效果',
  LIST_CALLOUT_HINT: '💡 为获得最佳视觉效果，建议安装 List Callouts 插件，它可以根据 emoji 自动为列表添加颜色样式。',
  SKIP_IMAGES_NAME: '跳过图片',
  SKIP_IMAGES_DESC: '同步时不包含图片资源，避免图片污染 Obsidian 库',
  SYNC_DAYS_LIMIT_NAME: '同步天数限制',
  SYNC_DAYS_LIMIT_DESC: '只同步最近 N 天内的备忘录（0 = 无限制）',

  // Auto sync settings
  AUTO_SYNC_STARTUP_NAME: '启动时自动同步',
  AUTO_SYNC_STARTUP_DESC: 'Obsidian 启动时补齐缺失的备忘录',
  STARTUP_DELAY_NAME: '启动同步延迟（秒）',
  STARTUP_DELAY_DESC: '启动后延迟多少秒开始同步',
  SKIP_IF_SYNCED_NAME: '今日已同步则跳过',
  SKIP_IF_SYNCED_DESC: '如果今天已经同步过则跳过启动同步',
  PERIODIC_SYNC_NAME: '定期同步间隔（分钟）',
  PERIODIC_SYNC_DESC: '定期补齐缺失的备忘录。设为 0 即可禁用。',

  // Buttons and commands
  SYNC_MEMOS: '智能同步备忘录',
  INCREMENTAL_SYNC_MEMOS: '增量同步（仅新内容）',
  FORCE_SYNC_MEMOS: '强制同步范围内的备忘录',

  // Notification messages
  SYNC_STARTING: '🌅 开始同步备忘录...',
  SYNC_SUCCESS: '✅ 备忘录同步成功！',
  SYNC_FAILED: '❌ 同步失败',
  FORCE_SYNC_STARTING: '🔄 开始强制同步...',
  FORCE_SYNC_SUCCESS: '✅ 强制同步完成！',
  FORCE_SYNC_FAILED: '❌ 强制同步失败',

  // Error messages
  NETWORK_ERROR: '无法连接到 Memos 服务器。',
  FETCH_MEMOS_ERROR: '无法获取备忘录',
  VIEW_ERROR_LOG: '查看同步错误日志',
  VIEW_ERROR_LOG_EMPTY: '暂无错误日志。',

  // Generic buttons
  CONFIRM_OK: '确定',
  CONFIRM_CANCEL: '取消',
};
