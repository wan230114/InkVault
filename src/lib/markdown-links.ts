export interface MarkdownFileLike {
  id: string;
  name: string;
}

export interface MarkdownFileLinkTarget {
  fileId: string;
  hash: string | null;
}

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function decodeBase64Url(value: string) {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function decodeVaultFilePath(fileId: string | null | undefined) {
  const prefix = "fs-file:";
  if (!fileId?.startsWith(prefix)) return null;
  return decodeBase64Url(fileId.slice(prefix.length));
}

function normalizePosixPath(value: string) {
  const parts: string[] = [];

  for (const part of value.replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      parts.pop();
      continue;
    }
    parts.push(part);
  }

  return parts.join("/");
}

function dirname(value: string) {
  const normalized = normalizePosixPath(value);
  const slashIndex = normalized.lastIndexOf("/");
  return slashIndex === -1 ? "" : normalized.slice(0, slashIndex);
}

function stripMarkdownLinkWrapper(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function splitHref(href: string) {
  const queryIndex = href.indexOf("?");
  const hashIndex = href.indexOf("#");
  const endIndexes = [queryIndex, hashIndex].filter((index) => index >= 0);
  const pathEnd = endIndexes.length > 0 ? Math.min(...endIndexes) : href.length;
  const hash = hashIndex >= 0 ? href.slice(hashIndex + 1) : null;

  return {
    path: href.slice(0, pathEnd),
    hash: hash ? safeDecodeURIComponent(hash) : null,
  };
}

function isNavigableMarkdownLink(href: string) {
  if (!href || href.startsWith("#")) return false;
  return !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href);
}

function buildDecodedPathCandidates(pathPart: string) {
  const raw = stripMarkdownLinkWrapper(pathPart);
  const candidates = new Set<string>();

  for (const value of [raw, safeDecodeURIComponent(raw)]) {
    candidates.add(value);
    if (value.includes("+")) {
      candidates.add(value.replace(/\+/g, " "));
    }
  }

  if (raw.includes("+")) {
    candidates.add(safeDecodeURIComponent(raw.replace(/\+/g, "%20")));
  }

  return [...candidates].map(stripMarkdownLinkWrapper).filter(Boolean);
}

function withMarkdownExtensions(pathValue: string) {
  if (/\.(?:md|markdown)$/i.test(pathValue)) return [pathValue];
  return [pathValue, `${pathValue}.md`, `${pathValue}.markdown`];
}

function basename(value: string) {
  const normalized = normalizePosixPath(value);
  const slashIndex = normalized.lastIndexOf("/");
  return slashIndex === -1 ? normalized : normalized.slice(slashIndex + 1);
}

function resolveCandidatePaths(pathValue: string, currentFileId: string | null | undefined) {
  const currentPath = decodeVaultFilePath(currentFileId);
  const currentDir = currentPath ? dirname(currentPath) : "";
  const normalizedInput = pathValue.replace(/\\/g, "/");
  const fromVaultRoot = normalizedInput.startsWith("/");
  const rootRelative = normalizePosixPath(normalizedInput.replace(/^\/+/, ""));

  if (fromVaultRoot || !currentDir) {
    return [rootRelative];
  }

  return [
    normalizePosixPath([currentDir, normalizedInput].filter(Boolean).join("/")),
    rootRelative,
  ];
}

function filePathForMatch(file: MarkdownFileLike) {
  return decodeVaultFilePath(file.id) ?? normalizePosixPath(file.name);
}

function parseMalformedExternalMarkdownHref(href: string) {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const pathWithoutLeadingSlash = url.pathname.replace(/^\/+/, "");
  const pathCandidates = buildDecodedPathCandidates(pathWithoutLeadingSlash);
  if (!pathCandidates.some((candidate) => /\.(?:md|markdown)$/i.test(candidate))) {
    return null;
  }

  const hostUuid = url.hostname.match(UUID_PATTERN)?.[0] ?? null;
  const pathUuid = pathCandidates.join(" ").match(UUID_PATTERN)?.[0] ?? null;
  const looksLikeCoercedRelativeLink = url.hostname.startsWith("xn--") || Boolean(hostUuid && pathUuid);
  if (!looksLikeCoercedRelativeLink) return null;

  return {
    hash: url.hash ? safeDecodeURIComponent(url.hash.slice(1)) : null,
    hostUuid,
    pathCandidates,
  };
}

function resolveMalformedExternalMarkdownFileLink(
  href: string,
  files: MarkdownFileLike[]
): MarkdownFileLinkTarget | null {
  const parsed = parseMalformedExternalMarkdownHref(href);
  if (!parsed) return null;

  const fileByPath = files.map((file) => ({
    file,
    path: normalizePosixPath(filePathForMatch(file)),
  }));

  for (const candidate of parsed.pathCandidates) {
    const normalizedCandidate = normalizePosixPath(candidate);
    const candidateBaseName = basename(normalizedCandidate);
    const matches = fileByPath.filter(({ path }) => {
      const baseNameMatches = basename(path) === candidateBaseName;
      const pathEndsWithCandidate = path === normalizedCandidate || path.endsWith(`/${normalizedCandidate}`);
      const hostMatches = !parsed.hostUuid || path.includes(parsed.hostUuid);
      return hostMatches && (baseNameMatches || pathEndsWithCandidate);
    });

    if (matches.length === 1) {
      return { fileId: matches[0].file.id, hash: parsed.hash };
    }
  }

  return null;
}

export function resolveMarkdownFileLink(
  href: unknown,
  currentFileId: string | null | undefined,
  files: MarkdownFileLike[]
): MarkdownFileLinkTarget | null {
  if (typeof href !== "string") return null;

  const trimmed = href.trim();
  const malformedExternalTarget = resolveMalformedExternalMarkdownFileLink(trimmed, files);
  if (malformedExternalTarget) return malformedExternalTarget;

  if (!isNavigableMarkdownLink(trimmed)) return null;

  const { path, hash } = splitHref(trimmed);
  if (!path.trim()) return null;

  const fileByPath = new Map<string, MarkdownFileLike>();
  for (const file of files) {
    fileByPath.set(normalizePosixPath(filePathForMatch(file)), file);
  }

  for (const candidate of buildDecodedPathCandidates(path)) {
    for (const candidateWithExtension of withMarkdownExtensions(candidate)) {
      for (const resolved of resolveCandidatePaths(candidateWithExtension, currentFileId)) {
        const file = fileByPath.get(resolved);
        if (file) {
          return { fileId: file.id, hash };
        }
      }
    }
  }

  return null;
}

export function isMarkdownFileLinkHref(href: unknown) {
  if (typeof href !== "string") return false;

  const trimmed = href.trim();
  if (parseMalformedExternalMarkdownHref(trimmed)) return true;

  if (!isNavigableMarkdownLink(trimmed)) return false;

  const { path } = splitHref(trimmed);
  if (!path.trim()) return false;

  return buildDecodedPathCandidates(path).some((candidate) => /\.(?:md|markdown)$/i.test(candidate));
}

export async function resolveMarkdownFileLinkWithFallback(
  href: unknown,
  currentFileId: string | null | undefined,
  files: MarkdownFileLike[],
  loadFiles: () => Promise<MarkdownFileLike[]>
) {
  const initialTarget = resolveMarkdownFileLink(href, currentFileId, files);
  if (initialTarget) return initialTarget;

  try {
    const latestFiles = await loadFiles();
    return resolveMarkdownFileLink(href, currentFileId, latestFiles);
  } catch {
    return null;
  }
}
