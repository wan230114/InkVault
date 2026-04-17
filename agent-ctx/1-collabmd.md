# Task 1 - CollabMD Online Markdown Editor

## Summary
Built a comprehensive online Markdown editor application (CollabMD) with the following features:

## Backend (API Routes)
- **Folders API**: CRUD operations for folder tree management (`/api/folders`, `/api/folders/[id]`, `/api/folders/[id]/move`)
- **Files API**: CRUD operations for markdown files (`/api/files`, `/api/files/[id]`, `/api/files/[id]/move`)
- **Upload API**: Multipart file upload with smart attachment folder management (`/api/upload`)
- **Attachments API**: Delete attachments and clean up markdown references (`/api/attachments/[id]`)

## Smart Attachment Logic
- When uploading images, saves to `{folderPath}/{filename}.assets/` pattern
- When moving files, physically moves attachments and updates all markdown links
- When moving folders, recursively processes all contained files
- Circular reference prevention for folder moves

## Frontend Components
- **FileTree**: Recursive folder/file tree with search, context menu, inline rename
- **MarkdownEditor**: Textarea-based editor with line numbers, paste/drop image upload, Tab/shortcut support
- **MarkdownPreview**: Live preview with syntax highlighting, GFM tables, task lists, blockquotes
- **EditorToolbar**: File name, save indicator, view mode toggle, formatting toolbar buttons
- **MoveDialog**: Folder tree picker for moving files/folders
- **NewItemDialog**: Create new files/folders with folder location selector

## State Management
- **Zustand store** (`editor-store.ts`): Central state for folders, files, editor content, UI state
- Auto-save with 2-second debounce
- Dirty state tracking

## UX Features
- Dark mode with next-themes
- Keyboard shortcuts (Ctrl+S, Ctrl+N, Ctrl+B, Ctrl+I, Ctrl+P, Tab)
- Toast notifications (sonner)
- Resizable split panes (react-resizable-panels)
- Responsive sidebar toggle
- Status bar with line/character count and save status
- Emerald/green accent color scheme (warm neutrals)

## Database
- SQLite with Prisma ORM
- 3 models: Folder, MarkdownFile, Attachment
- Seeded with sample data (folders, markdown files with rich content)
