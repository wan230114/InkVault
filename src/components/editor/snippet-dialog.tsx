"use client";

import React, { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  FileTextIcon,
  ClipboardListIcon,
  BookOpenIcon,
  UserIcon,
  FolderKanbanIcon,
  GitPullRequestIcon,
  BugIcon,
  CalendarIcon,
  CpuIcon,
  ScaleIcon,
  ContactIcon,
  CheckSquareIcon,
  SearchIcon,
  GitBranchIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Snippet {
  name: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  preview: string;
  content: string;
}

const snippets: Snippet[] = [
  {
    name: "Meeting Notes",
    description: "Date, attendees, agenda, action items, notes",
    category: "Common",
    icon: <ClipboardListIcon className="h-5 w-5" />,
    preview: "# Meeting Notes\n## Meeting Info\n- **Date**: {date}\n- **Attendees**:",
    content: `# Meeting Notes

## Meeting Info
- **Date**: {date}
- **Attendees**: 
- **Location**: 
- **Duration**: 

## Agenda
1. 
2. 
3. 

## Discussion Notes



## Action Items
- [ ] 
- [ ] 
- [ ] 

## Next Meeting
- **Date**: 
- **Topic**: 
`,
  },
  {
    name: "Blog Post",
    description: "Title, author, date, tags, excerpt, body",
    category: "Documentation",
    icon: <BookOpenIcon className="h-5 w-5" />,
    preview: "---\ntitle: Blog Post Title\nauthor: Name\ndate: {date}\ntags:",
    content: `---
title: Blog Post Title
author: Your Name
date: {date}
tags: [tag1, tag2]
excerpt: A brief description of your blog post
---

# Blog Post Title

> A brief excerpt or introduction to hook the reader.

## Introduction

Start with an engaging introduction that sets the context.

## Main Content

### Section 1

Write your first section here.

### Section 2

Continue with your second section.

## Conclusion

Summarize the key takeaways and provide a call to action.
`,
  },
  {
    name: "README",
    description: "Title, description, installation, usage, API, license",
    category: "Documentation",
    icon: <FileTextIcon className="h-5 w-5" />,
    preview: "# Project Name\n\n> A brief description of the project.\n\n## Features",
    content: `# Project Name

> A brief description of the project.

## Features

- Feature 1
- Feature 2
- Feature 3

## Installation

\`\`\`bash
npm install project-name
\`\`\`

## Usage

\`\`\`javascript
import { something } from 'project-name';

// Use it here
\`\`\`

## API

### \`methodName(param)\`

Description of the method.

- \`param\` - Description of parameter

**Returns**: Description of return value

## Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| option1 | string | "default" | Description |

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT
`,
  },
  {
    name: "Daily Journal",
    description: "Date, mood, gratitude, highlights, lessons",
    category: "Personal",
    icon: <CalendarIcon className="h-5 w-5" />,
    preview: "# Daily Journal - {date}\n\n## Mood\n😊 Great\n\n## Gratitude",
    content: `# Daily Journal - {date}

## Mood
😊 

## Gratitude
1. I'm grateful for...
2. I'm grateful for...
3. I'm grateful for...

## Highlights

- 

## Challenges

- 

## Lessons Learned

- 

## Tomorrow's Goals

- [ ] 
- [ ] 

## Notes

> 
`,
  },
  {
    name: "Project Brief",
    description: "Overview, goals, timeline, team, milestones",
    category: "Documentation",
    icon: <FolderKanbanIcon className="h-5 w-5" />,
    preview: "# Project Brief: Project Name\n\n## Overview\n\n## Goals\n\n## Timeline",
    content: `# Project Brief: Project Name

## Overview

A brief overview of the project, its purpose, and what it aims to achieve.

## Goals

1. **Goal 1**: Description
2. **Goal 2**: Description
3. **Goal 3**: Description

## Target Audience

- Primary: 
- Secondary: 

## Scope

### In Scope
- 
- 
- 

### Out of Scope
- 
- 

## Timeline

| Phase | Duration | Status |
|-------|----------|--------|
| Planning | 2 weeks | Not started |
| Development | 4 weeks | Not started |
| Testing | 2 weeks | Not started |
| Launch | 1 week | Not started |

## Team

| Role | Name |
|------|------|
| Project Manager | |
| Developer | |
| Designer | |

## Milestones

- [ ] Phase 1: Planning complete
- [ ] Phase 2: MVP ready
- [ ] Phase 3: Testing complete
- [ ] Phase 4: Launch
`,
  },
  {
    name: "Code Review",
    description: "File, reviewer, changes, comments, decision",
    category: "Technical",
    icon: <GitPullRequestIcon className="h-5 w-5" />,
    preview: "# Code Review\n\n## File(s) Reviewed\n\n## Reviewer\n\n## Changes",
    content: `# Code Review

## File(s) Reviewed
- \`path/to/file.ts\`

## Reviewer
- **Name**: 
- **Date**: {date}

## Summary of Changes

> Brief summary of what changed and why.

## Detailed Changes

### Change 1
\`\`\`
// Before
old code

// After
new code
\`\`\`

### Change 2
\`\`\`
// Before
old code

// After  
new code
\`\`\`

## Comments & Concerns

- 

## Performance Impact

- 

## Testing

- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing complete

## Decision

**Status**: ✅ Approved / ⚠️ Approved with changes / ❌ Changes requested

## Follow-up Actions

- [ ] 
`,
  },
  {
    name: "Bug Report",
    description: "Title, environment, steps, expected, actual, screenshots",
    category: "Technical",
    icon: <BugIcon className="h-5 w-5" />,
    preview: "# Bug Report: Bug Title\n\n## Environment\n\n## Steps to Reproduce",
    content: `# Bug Report: Bug Title

## Environment
- **OS**: 
- **Browser**: 
- **Version**: 
- **Device**: 

## Description

A clear description of what the bug is.

## Steps to Reproduce

1. 
2. 
3. 

## Expected Behavior

What you expected to happen.

## Actual Behavior

What actually happened.

## Screenshots

> Attach screenshots or screen recordings here.

## Error Messages

\`\`\`
Paste any error messages here
\`\`\`

## Additional Context

- Does this happen consistently? 
- Were there any recent changes?
- 

## Severity

- [ ] Critical - Blocks main functionality
- [ ] High - Major feature broken
- [ ] Medium - Feature partially broken
- [ ] Low - Minor issue / cosmetic
`,
  },
  {
    name: "Weekly Report",
    description: "Week, completed, in-progress, blocked, next week",
    category: "Common",
    icon: <CalendarIcon className="h-5 w-5" />,
    preview: "# Weekly Report\n\n## Week of {date}\n\n## Completed",
    content: `# Weekly Report

## Week of {date}

## Completed Tasks
- [x] 
- [x] 
- [x] 

## In Progress
- [ ] 
- [ ] 

## Blocked
- 
  **Blocker**: 
  **Resolution**: 

## Key Decisions
- 

## Metrics / Numbers
- 

## Learnings & Observations
- 

## Next Week's Plan
1. 
2. 
3. 

## Notes

> 
`,
  },
  {
    name: "Technical Doc",
    description: "Title, summary, architecture, API, examples",
    category: "Technical",
    icon: <CpuIcon className="h-5 w-5" />,
    preview: "# Technical Documentation\n\n## Summary\n\n## Architecture",
    content: `# Technical Documentation

## Summary

An overview of the system, module, or feature being documented.

## Architecture

### System Overview

\`\`\`
[Component A] --> [Component B] --> [Component C]
\`\`\`

### Data Flow

1. 
2. 
3. 

## API Reference

### Endpoint: \`GET /api/resource\`

**Description**: 

**Headers**:
| Header | Value |
|--------|-------|
| Authorization | Bearer token |
| Content-Type | application/json |

**Response**:
\`\`\`json
{
  "data": {},
  "status": "success"
}
\`\`\`

## Configuration

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| param1 | string | "value" | Description |

## Examples

### Example 1

\`\`\`javascript
// Code example
\`\`\`

## Troubleshooting

### Common Issues

**Issue**: Description
**Solution**: 

## References

- 
`,
  },
  {
    name: "Decision Record",
    description: "Title, status, context, decision, consequences",
    category: "Technical",
    icon: <ScaleIcon className="h-5 w-5" />,
    preview: "# Decision Record: Decision Title\n\n## Status\n✅ Accepted",
    content: `# Decision Record: Decision Title

## Status
✅ Accepted / ⚠️ Deprecated / ❌ Superseded by [ADR-XXX]

## Date
{date}

## Context

What is the issue that we're seeing that is motivating this decision or change?

### Considerations
- 
- 

## Decision

> What is the change that we're proposing and/or doing?

We will...

### Alternatives Considered

1. **Option A**: 
   - Pros: 
   - Cons: 

2. **Option B**: 
   - Pros: 
   - Cons: 

## Consequences

### Positive
- 

### Negative
- 

### Risks
- 

## References

- 
`,
  },
  {
    name: "Contact / Address Book",
    description: "Name, email, phone, address, notes",
    category: "Personal",
    icon: <ContactIcon className="h-5 w-5" />,
    preview: "# Address Book\n\n## Contacts\n\n### Name\n- **Email**:",
    content: `# Address Book

## Contacts

### Contact 1
- **Name**: 
- **Email**: 
- **Phone**: 
- **Company**: 
- **Address**: 
- **Notes**: 

### Contact 2
- **Name**: 
- **Email**: 
- **Phone**: 
- **Company**: 
- **Address**: 
- **Notes**: 

### Contact 3
- **Name**: 
- **Email**: 
- **Phone**: 
- **Company**: 
- **Address**: 
- **Notes**: 

## Groups

### Family
- 

### Work
- 

### Friends
- 

## Notes

> 
`,
  },
  {
    name: "Checklist",
    description: "Title, items with checkboxes, notes section",
    category: "Common",
    icon: <CheckSquareIcon className="h-5 w-5" />,
    preview: "# Checklist: Title\n\n## Items\n- [ ] Item 1\n- [ ] Item 2",
    content: `# Checklist: Title

**Created**: {date}

## Items

### Priority
- [ ] 
- [ ] 
- [ ] 

### Secondary
- [ ] 
- [ ] 
- [ ] 

### Optional
- [ ] 
- [ ] 

## Notes

> 

## Progress

**Completed**: 0 / Total

---
*Last updated: {date}*
`,
  },
  {
    name: "Mermaid Flowchart",
    description: "A simple flowchart diagram using Mermaid syntax",
    category: "Technical",
    icon: <GitBranchIcon className="h-5 w-5" />,
    preview: "```mermaid\ngraph TD\n    A[Start] --> B{Decision}\n    B -->|Yes| C[Action]",
    content: "# Flowchart\n\n```mermaid\ngraph TD\n    A[Start] --> B{Is it ready?}\n    B -->|Yes| C[Deploy to Production]\n    B -->|No| D[Run Tests]\n    D --> E{Tests Pass?}\n    E -->|Yes| C\n    E -->|No| F[Fix Issues]\n    F --> D\n    C --> G[Done!]\n```\n",
  },
];

const categories = ["All", "Common", "Documentation", "Technical", "Personal"];

interface SnippetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (content: string) => void;
}

export default function SnippetDialog({
  open,
  onOpenChange,
  onInsert,
}: SnippetDialogProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const filteredSnippets = useMemo(() => {
    return snippets.filter((snippet) => {
      const matchesSearch =
        !search.trim() ||
        snippet.name.toLowerCase().includes(search.toLowerCase()) ||
        snippet.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        activeCategory === "All" || snippet.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [search, activeCategory]);

  const getToday = () => {
    const d = new Date();
    return d.toISOString().split("T")[0];
  };

  const handleInsert = (snippet: Snippet) => {
    const content = snippet.content.replace(/\{date\}/g, getToday());
    onInsert(content);
    onOpenChange(false);
    setSearch("");
    setActiveCategory("All");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            ✨ Snippet Templates
          </DialogTitle>
          <DialogDescription>
            Choose a template to insert into your document.
          </DialogDescription>
        </DialogHeader>

        {/* Search */}
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={activeCategory === cat ? "default" : "outline"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>

        {/* Snippet Grid */}
        <div className="flex-1 overflow-y-auto -mx-1 px-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredSnippets.map((snippet) => (
              <button
                key={snippet.name}
                className={cn(
                  "text-left p-4 rounded-lg border hover:border-emerald-500/50 hover:bg-accent/50 transition-all duration-150 group",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:ring-offset-1"
                )}
                onClick={() => handleInsert(snippet)}
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 p-2 rounded-md bg-muted text-muted-foreground group-hover:text-emerald-500 group-hover:bg-emerald-500/10 transition-colors">
                    {snippet.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{snippet.name}</span>
                      <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                        {snippet.category}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {snippet.description}
                    </p>
                    <pre className="mt-2 text-[10px] text-muted-foreground/70 font-mono bg-muted/50 rounded p-2 overflow-hidden line-clamp-3">
                      {snippet.preview}
                    </pre>
                  </div>
                </div>
              </button>
            ))}
          </div>
          {filteredSnippets.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No templates match your search.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
