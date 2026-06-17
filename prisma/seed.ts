import { db } from "@/lib/db";

async function seed() {
  console.log("Seeding database...");

  // Create folders
  const notes = await db.folder.create({
    data: { name: "Notes" },
  });
  const projects = await db.folder.create({
    data: { name: "Projects" },
  });
  const docs = await db.folder.create({
    data: { name: "Docs", parentId: projects.id },
  });

  // Create files
  await db.markdownFile.create({
    data: {
      name: "Getting Started.md",
      content: [
        "# Welcome to InkVault",
        "",
        "InkVault, also named 墨库, is a local-first Markdown workspace with smart attachment management.",
        "",
        "## Features",
        "",
        "### Rich Editing",
        "- **Split-pane** live editing and preview",
        "- **Syntax highlighting** for code blocks",
        "- **Auto-save** with 2-second debounce",
        "- **Keyboard shortcuts** for common operations",
        "",
        "### File Organization",
        "- Create folders and sub-folders",
        "- Move files and folders",
        "- Context menu for quick actions",
        "- Search and filter files",
        "",
        "### Smart Attachments",
        "- **Paste images** directly into the editor",
        "- **Drag and drop** image support",
        "- Automatic attachment folder management",
        "- Links update when files are moved",
        "",
        "## Keyboard Shortcuts",
        "",
        "| Shortcut | Action |",
        "|----------|--------|",
        "| `Ctrl+S` | Save current file |",
        "| `Ctrl+N` | New file |",
        "| `Ctrl+Shift+N` | New folder |",
        "| `Ctrl+B` | Bold text |",
        "| `Ctrl+I` | Italic text |",
        "| `Ctrl+P` | Toggle view mode |",
        "| `Tab` | Insert 2 spaces |",
        "",
        "## Try it out",
        "",
        "1. Create a new file with the `+` button",
        "2. Try pasting an image into the editor",
        "3. Right-click on files for more options",
        "4. Toggle between Editor / Split / Preview modes",
        "",
        "---",
        "",
        "> *Tip: Images you paste will be automatically uploaded and linked in your markdown!*",
      ].join("\n"),
    },
  });

  await db.markdownFile.create({
    data: {
      name: "Project Ideas.md",
      content: [
        "# Project Ideas",
        "",
        "## Active Projects",
        "",
        "### [ ] Markdown Editor",
        "- [x] Basic editor with live preview",
        "- [x] File tree with folders",
        "- [x] Image paste support",
        "- [x] Dark mode",
        "- [ ] Collaborative editing",
        "- [ ] Version history",
        "- [ ] Export to PDF",
        "",
        "### [ ] API Documentation",
        "- [ ] REST API docs",
        "- [ ] WebSocket events",
        "- [ ] Authentication guide",
        "- [ ] Rate limiting",
        "",
        "## Backlog",
        "",
        "- Mobile app",
        "- Plugin system",
        "- Custom themes",
        "- LaTeX support",
        "- Mermaid diagrams",
        "",
        "---",
        "",
        "*Last updated: Today*",
      ].join("\n"),
      folderId: notes.id,
    },
  });

  await db.markdownFile.create({
    data: {
      name: "Daily Journal.md",
      content: [
        "# Daily Journal",
        "",
        "## April 17, 2026",
        "",
        "### Morning",
        "- Started working on the new InkVault editor",
        "- Set up the project structure",
        "- Implemented file tree navigation",
        "",
        "### Afternoon",
        "- Added live markdown preview",
        "- Implemented image upload with paste support",
        "- Set up auto-save functionality",
        "",
        "### Thoughts",
        "> Building tools is the best way to understand what you need as a user.",
        "",
        "The split-pane editor really changes the writing experience. Being able to see your formatted text while you type is invaluable.",
        "",
        "---",
        "",
        "*Keep writing, keep shipping!*",
      ].join("\n"),
      folderId: notes.id,
    },
  });

  await db.markdownFile.create({
    data: {
      name: "README.md",
      content: [
        "# Projects",
        "",
        "This folder contains project-related documentation and notes.",
        "",
        "## Current Projects",
        "",
        "1. **InkVault** - Local Markdown Workspace",
        "2. **API Docs** - REST API documentation",
        "",
        "## Notes",
        "",
        "Each project has its own subfolder with relevant documentation.",
      ].join("\n"),
      folderId: projects.id,
    },
  });

  await db.markdownFile.create({
    data: {
      name: "API Reference.md",
      content: [
        "# API Reference",
        "",
        "## Authentication",
        "",
        "```typescript",
        "// Example API call",
        "const response = await fetch('/api/files', {",
        "  method: 'GET',",
        "  headers: {",
        "    'Content-Type': 'application/json',",
        "  },",
        "});",
        "```",
        "",
        "## Endpoints",
        "",
        "### Files",
        "",
        "| Method | Endpoint | Description |",
        "|--------|----------|-------------|",
        "| GET | /api/files | List all files |",
        "| POST | /api/files | Create a file |",
        "| GET | /api/files/:id | Get file content |",
        "| PUT | /api/files/:id | Update file |",
        "| DELETE | /api/files/:id | Delete file |",
        "",
        "### Folders",
        "",
        "| Method | Endpoint | Description |",
        "|--------|----------|-------------|",
        "| GET | /api/folders | List folder tree |",
        "| POST | /api/folders | Create folder |",
        "| PUT | /api/folders/:id | Rename folder |",
        "| DELETE | /api/folders/:id | Delete folder |",
        "",
        "### Upload",
        "",
        "| Method | Endpoint | Description |",
        "|--------|----------|-------------|",
        "| POST | /api/upload | Upload attachment |",
        "| DELETE | /api/attachments/:id | Delete attachment |",
        "",
        "---",
        "",
        "*See source code for detailed request/response formats.*",
      ].join("\n"),
      folderId: docs.id,
    },
  });

  console.log("Seed completed!");
}

seed()
  .catch(console.error)
  .finally(() => db.$disconnect());
