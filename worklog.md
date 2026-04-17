---
Task ID: 1
Agent: Main Agent (with full-stack-developer subagent)
Task: Build CollabMD - Online Markdown Editor with Smart Attachment Management

Work Log:
- Researched collabmd (https://github.com/andes90/collabmd) and obsidian-custom-attachment-location (https://github.com/mnaoumov/obsidian-custom-attachment-location) projects
- Designed database schema with Folder, MarkdownFile, and Attachment models
- Set up Prisma with SQLite and pushed schema
- Built 8 API routes: folders CRUD, files CRUD, upload, move files, move folders, delete attachments
- Implemented smart attachment management: images save to `{folderPath}/{filename}.assets/` pattern
- Implemented file move with attachment relocation and markdown link auto-update
- Implemented folder move with recursive attachment path updates and circular reference prevention
- Built Zustand state store (editor-store.ts) with full CRUD actions and auto-save
- Built FileTree component with context menus, search, inline rename, and folder hierarchy
- Built MarkdownEditor with line numbers, paste/drop image upload, keyboard shortcuts (Ctrl+S/B/I/Tab)
- Built MarkdownPreview with syntax highlighting, tables, task lists, blockquotes
- Built EditorToolbar with formatting buttons, view mode toggle, save, sidebar toggle
- Built MoveDialog and NewItemDialog for file/folder management
- Configured emerald/green accent theme with dark mode support
- Applied custom markdown preview CSS styling
- Fixed module-not-found for remark-gfm (installed dependency)
- Fixed page.tsx useAutoSave bug (referenced out-of-scope variable)
- Added @tailwindcss/typography plugin for prose classes
- Created public/uploads directory for file storage

Stage Summary:
- Complete online markdown editor app built and running
- All API routes functional (verified via dev logs: 200 responses for GET/POST/DELETE)
- Smart attachment management: paste images → auto-save to .assets folder → auto-update links on move
- Resizable split-pane editor with 3 view modes (Editor/Split/Preview)
- Dark mode toggle with system preference support
- File tree with search, create, rename, delete, move operations
- Keyboard shortcuts: Ctrl+S (save), Ctrl+B (bold), Ctrl+I (italic), Ctrl+N (new file), Ctrl+P (toggle view)
- Auto-save with 2-second debounce
- Status bar with line/character count and save status indicator
