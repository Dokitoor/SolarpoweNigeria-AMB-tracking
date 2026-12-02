import type Tesseract from "tesseract.js";

export interface OcrExtractionResult {
  previewDataUrl: string;
  platformGuess: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  reposts: number | null;
  rawText: string;
  confidence: number;
}

type MetricKey = "views" | "likes" | "comments" | "reposts";

const METRIC_KEYWORDS: Record<MetricKey, string[]> = {
  views: [
    "post impressions",
    "video views",
    "impressions",
    "views",
    "plays",
    "accounts reached",
    "reach",
  ],
  likes: ["likes", "like", "reactions", "hearts"],
  comments: ["comments", "comment", "replies", "reply"],
  reposts: ["reposts", "repost", "retweets", "retweet", "shares", "share"],
};

const FALLBACK_VIEW_KEYWORDS = new Set(["accounts reached", "reach"]);

const NUMBER_TOKEN_RE = /(?:^|[\s:(])([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+(?:\.[0-9]+)?)\s*([kmbKMB])?(?=$|[\s).,;:%])/g;

export function parseCompactNumber(token: string): number | null {
  const cleaned = token.trim().replace(/\s+/g, "");
  if (!cleaned) return null;
  // Ignore time-like or percentage-like strings
  if (/[:/%]/.test(cleaned)) return null;

  const match = /^([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+(?:\.[0-9]+)?)([kmbKMB])?$/.exec(
    cleaned,
  );
  if (!match) return null;

  const numStr = match[1].replace(/,/g, "");
  const base = Number.parseFloat(numStr);
  if (!Number.isFinite(base) || base < 0) return null;

  const suffix = (match[2] ?? "").toLowerCase();
  const multiplier =
    suffix === "k"
      ? 1_000
      : suffix === "m"
        ? 1_000_000
        : suffix === "b"
          ? 1_000_000_000
          : 1;

  // Guard against years like 2025/2026 appearing near labels when no suffix
  const result = Math.round(base * multiplier);
  if (!suffix && (result === 2024 || result === 2025 || result === 2026 || result === 2027)) {
    return null;
  }
  return result;
}

function extractNumbersFromText(line: string): number[] {
  const results: number[] = [];
  let match: RegExpExecArray | null;
  NUMBER_TOKEN_RE.lastIndex = 0;
  while ((match = NUMBER_TOKEN_RE.exec(line)) !== null) {
    const raw = `${match[1]}${match[2] ?? ""}`;
    // Skip if immediately followed by % in original string
    const endIdx = match.index + match[0].length;
    if (line[endIdx] === "%") continue;
    const parsed = parseCompactNumber(raw);
    if (parsed !== null) results.push(parsed);
  }
  return results;
}

function detectPlatform(lowerText: string): string | null {
  if (
    lowerText.includes("detail expands") ||
    lowerText.includes("profile visits") ||
    lowerText.includes("reposts") ||
    lowerText.includes("retweets") ||
    lowerText.includes("post analytics")
  ) {
    return "X (Twitter)";
  }
  if (
    lowerText.includes("accounts reached") ||
    lowerText.includes("accounts engaged") ||
    lowerText.includes("post insights") ||
    lowerText.includes("reel insights")
  ) {
    return "Instagram";
  }
  if (
    lowerText.includes("post impressions") ||
    lowerText.includes("reactions") ||
    lowerText.includes("linkedin")
  ) {
    return "LinkedIn";
  }
  if (
    lowerText.includes("tiktok") ||
    lowerText.includes("for you") ||
    lowerText.includes("total play time") ||
    lowerText.includes("watched full video")
  ) {
    return "TikTok";
  }
  if (
    lowerText.includes("post reach") ||
    lowerText.includes("facebook") ||
    lowerText.includes("post interactions")
  ) {
    return "Facebook";
  }
  return null;
}

function matchKeywordInText(lower: string, metric: MetricKey): boolean {
  return METRIC_KEYWORDS[metric].some((kw) => {
    const re = new RegExp(`\\b${kw.replace(/\s+/g, "\\s+")}\\b`, "i");
    return re.test(lower);
  });
}

export function extractMetricsFromOcr(
  rawText: string,
  blocks: Tesseract.Block[] | null,
): Omit<OcrExtractionResult, "previewDataUrl" | "confidence"> {
  const normalizedText = rawText.replace(/\r/g, "");
  const lowerAll = normalizedText.toLowerCase();
  const lines = normalizedText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const found: Record<MetricKey, number | null> = {
    views: null,
    likes: null,
    comments: null,
    reposts: null,
  };

  const metricOrder: MetricKey[] = ["views", "likes", "comments", "reposts"];

  // Layer 1: Same-line regex ("Views 1,240", "1.4K Impressions", "Likes: 320")
  // Defer fallback view labels ("accounts reached" / "reach") until after primary
  // "views" / "impressions" passes across Layers 1-3.
  for (const key of metricOrder) {
    for (const kw of METRIC_KEYWORDS[key]) {
      if (key === "views" && FALLBACK_VIEW_KEYWORDS.has(kw)) continue;
      if (found[key] !== null) break;
      const kwPattern = kw.replace(/\s+/g, "\\s+");
      const afterRe = new RegExp(
        `\\b${kwPattern}\\b\\s*[:\\-–—]?\\s*([0-9][0-9.,]*\\s*[kmbKMB]?)\\b`,
        "i",
      );
      const beforeRe = new RegExp(
        `\\b([0-9][0-9.,]*\\s*[kmbKMB]?)\\s*\\b${kwPattern}\\b`,
        "i",
      );
      for (const line of lines) {
        const lower = line.toLowerCase();
        const mAfter = afterRe.exec(lower);
        if (mAfter) {
          const val = parseCompactNumber(mAfter[1]);
          if (val !== null) {
            found[key] = val;
            break;
          }
        }
        const mBefore = beforeRe.exec(lower);
        if (mBefore) {
          const val = parseCompactNumber(mBefore[1]);
          if (val !== null) {
            found[key] = val;
            break;
          }
        }
      }
    }
  }

  // Layer 2: Multi-column header row paired with adjacent numeric row
  for (let i = 0; i < lines.length; i++) {
    const lower = lines[i].toLowerCase();
    const matchedKeys: Array<{ key: MetricKey; pos: number }> = [];
    for (const key of metricOrder) {
      for (const kw of METRIC_KEYWORDS[key]) {
        const idx = lower.search(new RegExp(`\\b${kw.replace(/\s+/g, "\\s+")}\\b`, "i"));
        if (idx >= 0) {
          matchedKeys.push({ key, pos: idx });
          break;
        }
      }
    }
    if (matchedKeys.length >= 2) {
      matchedKeys.sort((a, b) => a.pos - b.pos);
      const candidates = [lines[i + 1], lines[i - 1]].filter(Boolean);
      for (const adj of candidates) {
        const nums = extractNumbersFromText(adj);
        if (nums.length >= matchedKeys.length) {
          matchedKeys.forEach((mk, idx) => {
            if (found[mk.key] === null && nums[idx] !== undefined) {
              found[mk.key] = nums[idx];
            }
          });
          break;
        }
      }
    }
  }

  // Layer 3: Single-metric stacked card (Label on line i, standalone number on i+1 or i-1)
  for (let i = 0; i < lines.length; i++) {
    const lower = lines[i].toLowerCase();
    for (const key of metricOrder) {
      if (found[key] !== null) continue;
      if (!matchKeywordInText(lower, key)) continue;

      // Avoid lines that match multiple metrics to prevent cross-assignment
      const otherMatches = metricOrder.filter(
        (other) => other !== key && matchKeywordInText(lower, other),
      );
      if (otherMatches.length > 0) continue;

      const nextNums = i + 1 < lines.length ? extractNumbersFromText(lines[i + 1]) : [];
      const prevNums = i - 1 >= 0 ? extractNumbersFromText(lines[i - 1]) : [];
      if (nextNums.length === 1) {
        found[key] = nextNums[0];
      } else if (prevNums.length === 1) {
        found[key] = prevNums[0];
      }
    }
  }

  // Layer 4: Spatial bounding-box matching using Tesseract word boxes
  if (blocks && blocks.length > 0) {
    interface FlatWord {
      text: string;
      lower: string;
      cx: number;
      cy: number;
      h: number;
      num: number | null;
    }

    const words: FlatWord[] = [];
    for (const block of blocks) {
      for (const para of block.paragraphs) {
        for (const line of para.lines) {
          for (const w of line.words) {
            const clean = w.text.trim();
            if (!clean) continue;
            const num = parseCompactNumber(clean);
            words.push({
              text: clean,
              lower: clean.toLowerCase().replace(/[^a-z]/g, ""),
              cx: (w.bbox.x0 + w.bbox.x1) / 2,
              cy: (w.bbox.y0 + w.bbox.y1) / 2,
              h: Math.max(12, w.bbox.y1 - w.bbox.y0),
              num,
            });
          }
        }
      }
    }

    const numWords = words.filter((w) => w.num !== null);

    for (const key of metricOrder) {
      if (found[key] !== null) continue;
      const singleTokens = METRIC_KEYWORDS[key].filter((k) => !k.includes(" "));
      const labelWords = words.filter((w) => singleTokens.includes(w.lower));

      let bestVal: number | null = null;
      let bestDist = Infinity;

      for (const lw of labelWords) {
        for (const nw of numWords) {
          const dx = nw.cx - lw.cx;
          const dy = nw.cy - lw.cy;
          // Look within ~4.5x line height vertically and ~10x horizontally
          if (Math.abs(dy) > lw.h * 4.5 || Math.abs(dx) > lw.h * 12) continue;
          // Prefer numbers directly above/below (small dx) or to the right on same line
          const sameLineRight = Math.abs(dy) <= lw.h * 0.8 && dx > 0;
          const stacked = Math.abs(dx) <= lw.h * 4 && Math.abs(dy) <= lw.h * 3.5;
          if (!sameLineRight && !stacked) continue;

          const dist = Math.hypot(dx * 0.6, dy);
          if (dist < bestDist) {
            bestDist = dist;
            bestVal = nw.num;
          }
        }
      }
      if (bestVal !== null) {
        found[key] = bestVal;
      }
    }
  }

  // Final fallback for Views using "accounts reached" / "reach" if no direct
  // Views/Impressions/Plays figure was detected.
  if (found.views === null) {
    for (const kw of ["accounts reached", "reach"]) {
      const kwPattern = kw.replace(/\s+/g, "\\s+");
      const afterRe = new RegExp(
        `\\b${kwPattern}\\b\\s*[:\\-–—]?\\s*([0-9][0-9.,]*\\s*[kmbKMB]?)\\b`,
        "i",
      );
      const beforeRe = new RegExp(
        `\\b([0-9][0-9.,]*\\s*[kmbKMB]?)\\s*\\b${kwPattern}\\b`,
        "i",
      );
      for (const line of lines) {
        const lower = line.toLowerCase();
        const m = afterRe.exec(lower) ?? beforeRe.exec(lower);
        if (m) {
          const val = parseCompactNumber(m[1]);
          if (val !== null) {
            found.views = val;
            break;
          }
        }
      }
      if (found.views !== null) break;
    }
  }

  return {
    platformGuess: detectPlatform(lowerAll),
    views: found.views,
    likes: found.likes,
    comments: found.comments,
    reposts: found.reposts,
    rawText: normalizedText.trim(),
  };
}

async function prepareCanvases(file: File): Promise<{
  ocrCanvas: HTMLCanvasElement;
  previewDataUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image file."));
      el.src = objectUrl;
    });

    // Upscale small screenshots for sharper Tesseract digit recognition
    const scale = img.naturalWidth < 1200 ? Math.min(2, 1400 / img.naturalWidth) : 1;
    const ocrWidth = Math.round(img.naturalWidth * scale);
    const ocrHeight = Math.round(img.naturalHeight * scale);
    const ocrCanvas = document.createElement("canvas");
    ocrCanvas.width = ocrWidth;
    ocrCanvas.height = ocrHeight;
    const ocrCtx = ocrCanvas.getContext("2d");
    if (ocrCtx) {
      ocrCtx.imageSmoothingEnabled = true;
      ocrCtx.imageSmoothingQuality = "high";
      ocrCtx.drawImage(img, 0, 0, ocrWidth, ocrHeight);
    }

    // Compact preview thumbnail for localStorage persistence
    const maxPreviewW = 720;
    const previewScale = img.naturalWidth > maxPreviewW ? maxPreviewW / img.naturalWidth : 1;
    const previewCanvas = document.createElement("canvas");
    previewCanvas.width = Math.round(img.naturalWidth * previewScale);
    previewCanvas.height = Math.round(img.naturalHeight * previewScale);
    const previewCtx = previewCanvas.getContext("2d");
    if (previewCtx) {
      previewCtx.drawImage(img, 0, 0, previewCanvas.width, previewCanvas.height);
    }
    const previewDataUrl = previewCanvas.toDataURL("image/jpeg", 0.72);

    return { ocrCanvas, previewDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function runScreenshotOcr(
  file: File,
  onProgress?: (progress: number, status: string) => void,
): Promise<OcrExtractionResult> {
  onProgress?.(5, "Preparing screenshot...");
  const { ocrCanvas, previewDataUrl } = await prepareCanvases(file);

  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/tesseract/worker.min.js",
    corePath: "/tesseract",
    logger: (msg) => {
      if (typeof msg.progress === "number") {
        onProgress?.(Math.round(10 + msg.progress * 85), msg.status || "Reading metrics...");
      }
    },
  });

  try {
    const result = await worker.recognize(
      ocrCanvas,
      {},
      { text: true, blocks: true },
    );
    onProgress?.(98, "Extracting views, likes & comments...");
    const parsed = extractMetricsFromOcr(
      result.data.text ?? "",
      result.data.blocks ?? null,
    );
    onProgress?.(100, "Complete");
    return {
      ...parsed,
      previewDataUrl,
      confidence: Math.round(result.data.confidence ?? 0),
    };
  } finally {
    await worker.terminate();
  }
}

