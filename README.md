# 墨库 InkVault

**中文名：墨库**  
**English name: InkVault**

墨库 InkVault 是一个本地优先的 Markdown 知识库工作台。它的目标不是做一个只能在线编辑单篇文档的编辑器，而是像 Obsidian 一样打开电脑上任意位置的文件夹，把真实的 `.md` / `.markdown` 文件作为库来浏览、编辑、预览、搜索和管理。

![InkVault screenshot](./screenshot-app.png)

## 名字说明

- **墨库**：强调“文字、笔记、资料、文稿”的长期沉淀，也对应项目中的文件夹库和知识库概念。
- **InkVault**：`Ink` 代表写作与 Markdown 内容，`Vault` 对应 Obsidian 式的本地文件夹库。

## 核心能力

- **本地文件夹库**：从左下角项目入口打开电脑任意位置的文件夹作为 vault。
- **最近项目切换**：快速切换 Internal Library、最近打开的本地项目，或打开新的绝对路径。
- **Obsidian 式文件树**：文件夹点击默认展开/折叠，文件和文件夹默认按名称自然排序。
- **Markdown 源码编辑**：支持实时保存、快捷键、查找替换、字数统计、打字机模式等。
- **富文本编辑**：基于 MDXEditor，支持常见 Markdown 结构、表格、代码块、图片预览。
- **实时预览与分屏**：支持 editor / split / preview 三种视图，并提供滚动同步。
- **相对路径图片**：本地 vault 中的 `![](image/foo.png)` 会按当前 Markdown 文件位置解析。
- **附件与图片管理**：支持图片灯箱、资源浏览、孤儿附件检查和基础附件管理。
- **标签页与历史**：支持多文件标签页、版本历史、文件恢复与基础历史记录。
- **搜索与导航**：支持文件搜索、正文搜索、目录导航、命令面板。
- **导出与打印**：支持 Markdown / HTML / Plain Text 导出和打印预览。
- **AI 写作助手**：内置 AI assistant 接口，可用于改写、续写和插入内容。

## 技术栈

- **Framework**: Next.js 16, React 19
- **Runtime / Package Manager**: Bun
- **UI**: Tailwind CSS, shadcn-style components, Radix UI, Lucide icons
- **Editor**: MDXEditor, React Markdown, CodeMirror integration
- **State**: Zustand
- **Database**: Prisma + SQLite
- **Markdown**: remark-gfm, rehype-highlight, Mermaid

## 快速开始

### 1. 安装依赖

```bash
bun install
```

### 2. 配置数据库

项目使用 Prisma + SQLite。开发环境可以直接创建 `.env`：

```bash
DATABASE_URL=file:../db/custom.db
```

如果你想把数据库放在项目目录内，也可以改成：

```bash
DATABASE_URL=file:./dev.db
```

### 3. 初始化 Prisma

```bash
bun run db:generate
bun run db:push
```

### 4. 启动开发服务器

```bash
bun run dev
```

默认访问：

```text
http://localhost:3000
```

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `bun run dev` | 启动开发服务器，监听 `0.0.0.0:3000` |
| `bun run build` | 构建生产版本 |
| `bun run start` | 启动 standalone 生产服务 |
| `bun run lint` | 运行 ESLint |
| `bun run db:generate` | 生成 Prisma Client |
| `bun run db:push` | 同步 Prisma schema 到 SQLite |
| `bun run db:migrate` | 创建并执行开发迁移 |
| `bun run db:reset` | 重置数据库 |

## 使用方式

### 打开本地项目

1. 启动应用后，点击左下角项目卡片。
2. 选择最近打开的项目，或点击 **Open Other Project...**。
3. 输入电脑上的绝对文件夹路径，例如：

```text
/Users/chenjun/Documents/Notes
```

打开后，InkVault 会扫描该文件夹下的 `.md` / `.markdown` 文件，并保留真实目录结构。

### Internal Library 与本地 Vault

InkVault 有两种工作模式：

- **Internal Library**：使用 SQLite 数据库保存文件、文件夹、附件和历史记录。
- **Local Vault**：直接读取和写入电脑上的真实 Markdown 文件夹。

当前活动 vault 和最近路径保存在：

```text
db/vaults.json
```

这个文件已加入 `.gitignore`，避免把个人电脑路径提交到仓库。

### Markdown 图片相对路径

在本地 vault 中，图片会按当前 Markdown 文件所在目录解析：

```markdown
![](image/example.png)
![](./image/example.png)
![](../assets/example.png)
```

应用会通过内部资源接口读取图片，并限制路径不能逃出当前 vault。

## 快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl/Cmd + S` | 保存当前文件 |
| `Ctrl/Cmd + N` | 新建文件 |
| `Ctrl/Cmd + Shift + N` | 新建文件夹 |
| `Ctrl/Cmd + B` | 加粗 |
| `Ctrl/Cmd + I` | 斜体 |
| `Ctrl/Cmd + P` | 切换 editor / split / preview |
| `Ctrl/Cmd + Shift + E` | 切换 Rich / Source 编辑模式 |
| `Ctrl/Cmd + F` | 查找 |
| `Ctrl/Cmd + Shift + A` | 打开 AI 助手 |
| `Ctrl/Cmd + /` | 打开快捷键面板 |
| `F2` | 重命名当前文件 |
| `Alt + Z` | 切换自动换行 |

## 目录结构

```text
src/
  app/                  Next.js App Router 页面和 API
  app/api/              文件、文件夹、vault、附件、搜索、AI 等接口
  components/editor/    编辑器、预览、文件树、工具栏和弹窗
  components/ui/        通用 UI 组件
  lib/                  Prisma、vault、Markdown 资源解析、滚动同步等工具
  store/                Zustand 编辑器状态
prisma/
  schema.prisma         SQLite 数据模型
db/
  custom.db             本地开发数据库
public/
  ...                   静态资源
```

## 数据与隐私

- 本地 vault 模式会直接读写你选择的文件夹。
- Internal Library 模式的数据存储在 SQLite 数据库中。
- `db/vaults.json` 只保存当前机器的 vault 路径，并默认不提交。
- `.env` 默认不提交；请不要把私有路径、密钥或 AI 服务配置提交到公共仓库。

## 开发注意事项

- 文件树排序默认为名称自然排序，保持类似系统文件管理器和 Obsidian 的阅读体验。
- Rich editor 与 Source editor 共用同一份 Markdown 内容，修编辑器同步时要重点验证切换模式和保存时机。
- 主编辑区和预览区滚动同步使用显式 ref 绑定，避免全局选择器命中打印预览或弹窗里的预览节点。
- 本地 vault 的相对图片路径需要通过 `/api/vaults/assets` 解析，不能直接当作站点根路径访问。

## 常见问题

### `Unable to open the database file`

检查 `.env` 中的 `DATABASE_URL` 是否指向存在且可写的路径。当前推荐：

```bash
DATABASE_URL=file:../db/custom.db
```

然后执行：

```bash
bun run db:generate
bun run db:push
```

### Next.js 提示 workspace root 推断错误

项目已在 `next.config.ts` 中设置 `outputFileTracingRoot: process.cwd()`。如果仍提示多个 lockfile，请确认是否在用户主目录或父目录存在额外 `package-lock.json`。

### 本地图片不显示

确认图片路径是相对当前 Markdown 文件的真实路径，并且图片文件在当前 vault 内。路径越过 vault 根目录会被拒绝。

## 当前维护清单

项目优化和修复记录维护在：

```text
PROJECT_OPTIMIZATION_CHECKLIST.md
```

后续建议继续按清单逐项优化，优先处理附件上传路径统一、Rich/Source 状态同步和最小 E2E 回归。

