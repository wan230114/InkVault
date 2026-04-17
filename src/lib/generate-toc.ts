/**
 * Generates a Markdown Table of Contents from markdown content.
 * Parses headings (h1-h6) and outputs a properly indented TOC.
 */
export function generateTOC(content: string): string {
  const headingRegex = /^#{1,6}\s+(.+)$/gm;
  const headings: Array<{ level: number; text: string }> = [];
  let match;

  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[0].indexOf("#") + 1;
    const text = match[1].trim();
    headings.push({ level, text });
  }

  if (headings.length === 0) return "";

  const minLevel = Math.min(...headings.map((h) => h.level));

  const slugify = (text: string): string => {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-");
  };

  const slugCounts: Record<string, number> = {};
  const getUniqueSlug = (text: string): string => {
    const base = slugify(text);
    slugCounts[base] = (slugCounts[base] || 0) + 1;
    return slugCounts[base] > 1 ? `${base}-${slugCounts[base]}` : base;
  };

  const lines: string[] = ["## Table of Contents", ""];

  for (const heading of headings) {
    const indent = "  ".repeat(heading.level - minLevel);
    const slug = getUniqueSlug(heading.text);
    lines.push(`${indent}- [${heading.text}](#${slug})`);
  }

  return lines.join("\n");
}
