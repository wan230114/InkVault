export interface MarkdownImageRef {
  src: string;
  alt: string;
}

const APP_ASSET_PREFIXES = [
  "/api/",
  "/asset/",
  "/assets/",
  "/uploads/",
  "/.assets/",
];

export function isExternalImageSrc(src: string) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src);
}

export function isAppServedImageSrc(src: string) {
  return APP_ASSET_PREFIXES.some((prefix) => src.startsWith(prefix));
}

export function resolveMarkdownImageSrc(src: unknown, fileId: string | null | undefined) {
  if (typeof src !== "string") return "";

  const trimmed = src.trim();
  if (!trimmed) return "";

  if (!fileId?.startsWith("fs-file:")) return trimmed;
  if (isExternalImageSrc(trimmed) || isAppServedImageSrc(trimmed)) return trimmed;

  const params = new URLSearchParams({
    fileId,
    src: trimmed,
  });
  return `/api/vaults/assets?${params.toString()}`;
}

export function parseImagesFromMarkdown(content: string, fileId?: string | null): MarkdownImageRef[] {
  const images: MarkdownImageRef[] = [];
  const imgRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
  let match;

  while ((match = imgRegex.exec(content)) !== null) {
    const rawSrc = match[2].trim();
    const src = rawSrc.startsWith("<") && rawSrc.endsWith(">")
      ? rawSrc.slice(1, -1)
      : rawSrc;
    images.push({
      alt: match[1] || "",
      src: resolveMarkdownImageSrc(src, fileId),
    });
  }

  const htmlImgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*(?:alt=["']([^"']*)["'])?/gi;
  while ((match = htmlImgRegex.exec(content)) !== null) {
    images.push({
      alt: match[2] || "",
      src: resolveMarkdownImageSrc(match[1], fileId),
    });
  }

  return images;
}
