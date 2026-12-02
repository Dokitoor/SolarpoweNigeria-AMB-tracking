"use client";

import { useMemo, useRef, useState } from "react";
import {
  RiAddCircleLine,
  RiCheckDoubleLine,
  RiDeleteBin6Line,
  RiEyeLine,
  RiFileTextLine,
  RiImageLine,
  RiMagicLine,
  RiUploadCloud2Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  FileUpload,
  formatFileSize,
} from "@/components/base/file-upload/file-upload";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { NumberField } from "@/components/base/number-field/number-field";
import { ProgressBar } from "@/components/base/progress/progress";
import { toast } from "@/components/base/toast/toast";
import type { UploadedScreenshotProof } from "@/lib/report-schema";
import { runScreenshotOcr } from "@/lib/screenshot-ocr";

export interface ExtractedTotals {
  views: number;
  likes: number;
  comments: number;
  reposts: number;
}

export interface ScreenshotOcrUploaderProps {
  screenshots: UploadedScreenshotProof[];
  onScreenshotsChange: (next: UploadedScreenshotProof[]) => void;
  onApplyTotals: (totals: ExtractedTotals, mode: "replace" | "add") => void;
  hasExistingMetrics: boolean;
}

export function ScreenshotOcrUploader({
  screenshots,
  onScreenshotsChange,
  onApplyTotals,
  hasExistingMetrics,
}: ScreenshotOcrUploaderProps) {
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("Initializing OCR engine...");
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [queueInfo, setQueueInfo] = useState<string | null>(null);
  const [inspectItem, setInspectItem] = useState<UploadedScreenshotProof | null>(
    null,
  );
  const multiInputRef = useRef<HTMLInputElement>(null);

  const combinedTotals = useMemo<ExtractedTotals>(() => {
    return screenshots.reduce(
      (acc, item) => ({
        views: acc.views + (item.extractedViews ?? 0),
        likes: acc.likes + (item.extractedLikes ?? 0),
        comments: acc.comments + (item.extractedComments ?? 0),
        reposts: acc.reposts + (item.extractedReposts ?? 0),
      }),
      { views: 0, likes: 0, comments: 0, reposts: 0 },
    );
  }, [screenshots]);

  const processFiles = async (incomingFiles: File[]) => {
    const validFiles = incomingFiles.filter((file) => {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = ["png", "jpg", "jpeg", "webp"].includes(ext) || file.type.startsWith("image/");
      if (!allowed) {
        toast.error(`Skipped "${file.name}"`, {
          description: "Upload PNG, JPG, or WEBP analytics screenshots.",
        });
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`Skipped "${file.name}"`, {
          description: "Screenshot exceeds the 10 MB size limit.",
        });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setOcrRunning(true);
    let currentList = [...screenshots];
    let batchViews = 0;
    let batchLikes = 0;
    let batchComments = 0;
    let batchReposts = 0;
    let anyDetected = false;

    try {
      for (let i = 0; i < validFiles.length; i += 1) {
        const file = validFiles[i];
        setOcrProgress(5);
        setOcrStatus("Loading OCR engine...");
        setActiveFileName(file.name);
        setQueueInfo(
          validFiles.length > 1 ? `(${i + 1} of ${validFiles.length}) ` : null,
        );

        try {
          const result = await runScreenshotOcr(file, (pct, status) => {
            setOcrProgress(pct);
            setOcrStatus(status);
          });

          const proof: UploadedScreenshotProof = {
            id: `ocr-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            fileName: file.name,
            fileSize: file.size,
            previewDataUrl: result.previewDataUrl,
            platformGuess: result.platformGuess,
            extractedViews: result.views,
            extractedLikes: result.likes,
            extractedComments: result.comments,
            extractedReposts: result.reposts,
            rawOcrText: result.rawText,
            confidence: result.confidence,
          };

          currentList = [...currentList, proof];
          onScreenshotsChange(currentList);

          if (result.views !== null) {
            batchViews += result.views;
            anyDetected = true;
          }
          if (result.likes !== null) {
            batchLikes += result.likes;
            anyDetected = true;
          }
          if (result.comments !== null) {
            batchComments += result.comments;
            anyDetected = true;
          }
          if (result.reposts !== null) {
            batchReposts += result.reposts;
            anyDetected = true;
          }
        } catch (err) {
          toast.error(`OCR scan failed for ${file.name}`, {
            description:
              err instanceof Error
                ? err.message
                : "Could not process this screenshot.",
          });
        }
      }

      if (anyDetected) {
        const summaryParts: string[] = [];
        if (batchViews > 0) summaryParts.push(`${batchViews.toLocaleString()} views`);
        if (batchLikes > 0) summaryParts.push(`${batchLikes.toLocaleString()} likes`);
        if (batchComments > 0) summaryParts.push(`${batchComments.toLocaleString()} comments`);
        if (batchReposts > 0) summaryParts.push(`${batchReposts.toLocaleString()} reposts`);

        if (!hasExistingMetrics) {
          onApplyTotals(
            {
              views: batchViews,
              likes: batchLikes,
              comments: batchComments,
              reposts: batchReposts,
            },
            "replace",
          );
          toast.success(
            validFiles.length > 1
              ? `Scanned ${validFiles.length} screenshots & populated metrics`
              : "Screenshot scanned & metrics populated",
            { description: summaryParts.join(" · ") },
          );
        } else {
          toast.success(
            validFiles.length > 1
              ? `Extracted metrics from ${validFiles.length} screenshots`
              : "Metrics extracted from screenshot",
            {
              description: `${summaryParts.join(" · ")} — click Apply Totals to sync.`,
            },
          );
        }
      } else if (currentList.length > screenshots.length) {
        toast.info("Screenshot uploaded", {
          description:
            "OCR could not auto-detect labelled numbers. Enter or adjust them on the card below.",
        });
      }
    } finally {
      setOcrRunning(false);
      setActiveFileName(null);
      setQueueInfo(null);
      setOcrProgress(0);
    }
  };

  const handleUploadComplete = async (file: File) => {
    await processFiles([file]);
  };

  const updateProofMetric = (
    id: string,
    field:
      | "extractedViews"
      | "extractedLikes"
      | "extractedComments"
      | "extractedReposts",
    value: number | undefined,
  ) => {
    onScreenshotsChange(
      screenshots.map((item) =>
        item.id === id ? { ...item, [field]: value ?? null } : item,
      ),
    );
  };

  const removeProof = (id: string) => {
    onScreenshotsChange(screenshots.filter((item) => item.id !== id));
    toast.info("Screenshot removed");
  };

  return (
    <div
      id="screenshot-ocr"
      onPaste={(event) => {
        if (ocrRunning) return;
        const pastedFiles = Array.from(event.clipboardData?.items ?? [])
          .filter((item) => item.type.startsWith("image/"))
          .map((item) => item.getAsFile())
          .filter((f): f is File => f !== null);
        if (pastedFiles.length > 0) {
          event.preventDefault();
          void processFiles(pastedFiles);
        }
      }}
      className="scroll-mt-24 flex flex-col gap-4 rounded-2xl border border-border-button-default bg-background-secondary-default/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-100 text-accent-600 dark:bg-accent-950 dark:text-accent-300">
            <RiMagicLine className="size-4" aria-hidden />
          </span>
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body-medium text-text-primary">
                Upload Analytics Screenshots (Auto-OCR Extraction)
              </span>
              <Chip variant="caption" color="blue">
                Client-side OCR
              </Chip>
              {screenshots.length > 0 ? (
                <Chip variant="caption" color="lime" className="tabular-nums">
                  {screenshots.length} uploaded
                </Chip>
              ) : null}
            </div>
            <p className="text-body-2-regular text-text-secondary">
              Upload or paste (<kbd className="font-mono text-caption-1-medium">Ctrl+V</kbd>) dashboard screenshots from X, Instagram, LinkedIn, TikTok, or Facebook to auto-extract views, likes, comments, and reposts.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <input
            ref={multiInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            aria-label="Upload one or more analytics screenshots"
            className="sr-only"
            onChange={(event) => {
              const chosen = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (chosen.length > 0) {
                void processFiles(chosen);
              }
            }}
          />
          <Button
            type="button"
            variant="primary"
            size="small"
            leadingIcon={RiUploadCloud2Line}
            disabled={ocrRunning}
            onClick={() => multiInputRef.current?.click()}
          >
            {ocrRunning ? "Scanning..." : "Upload Screenshot(s)"}
          </Button>
        </div>
      </div>

      <FileUpload
        allowedExtensions={["png", "jpg", "jpeg", "webp"]}
        maxBytes={10 * 1024 * 1024}
        onUploadComplete={handleUploadComplete}
      />

      {ocrRunning ? (
        <div className="flex flex-col gap-2 rounded-2lg border border-separator-border bg-background-primary-default p-3.5">
          <ProgressBar
            label={`Scanning ${queueInfo ?? ""}${activeFileName ?? "screenshot"} (${ocrStatus})`}
            value={ocrProgress}
            size="md"
          />
        </div>
      ) : null}

      {screenshots.length > 0 ? (
        <div className="flex flex-col gap-3">
          {/* Uploaded screenshot proof cards */}
          <div className="grid grid-cols-1 gap-3">
            {screenshots.map((shot) => (
              <div
                key={shot.id}
                className="flex flex-col gap-4 rounded-2xl border border-border-button-default bg-background-primary-default p-3.5 sm:flex-row sm:items-start sm:p-4"
              >
                {/* Clickable thumbnail */}
                <button
                  type="button"
                  onClick={() => setInspectItem(shot)}
                  className="group relative h-32 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-separator-border bg-background-secondary-default outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:h-28 sm:w-40"
                  title="Inspect screenshot & raw OCR text"
                >
                  <img
                    src={shot.previewDataUrl}
                    alt={shot.fileName}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-md bg-background-primary-default/90 px-2 py-0.5 text-caption-2-medium text-text-primary shadow-xs">
                    <RiEyeLine className="size-3" aria-hidden />
                    <span>Inspect OCR</span>
                  </span>
                </button>

                {/* Metadata + Editable Extracted Fields */}
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-body-medium text-text-primary">
                          {shot.fileName}
                        </span>
                        {shot.platformGuess ? (
                          <Chip variant="caption" color="purple">
                            {shot.platformGuess}
                          </Chip>
                        ) : null}
                        <Chip
                          variant="caption"
                          color={shot.confidence >= 60 ? "lime" : "yellow"}
                        >
                          {shot.confidence}% OCR conf.
                        </Chip>
                      </div>
                      <span className="text-caption-1-regular text-text-tertiary">
                        {formatFileSize(shot.fileSize)} · Review or fine-tune detected numbers below
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      iconOnly
                      leadingIcon={RiDeleteBin6Line}
                      aria-label={`Remove ${shot.fileName}`}
                      onClick={() => removeProof(shot.id)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <NumberField
                      label="Views"
                      size="small"
                      minValue={0}
                      placeholder="0"
                      value={shot.extractedViews ?? NaN}
                      onChange={(v) =>
                        updateProofMetric(
                          shot.id,
                          "extractedViews",
                          Number.isNaN(v) ? undefined : v,
                        )
                      }
                    />
                    <NumberField
                      label="Likes"
                      size="small"
                      minValue={0}
                      placeholder="0"
                      value={shot.extractedLikes ?? NaN}
                      onChange={(v) =>
                        updateProofMetric(
                          shot.id,
                          "extractedLikes",
                          Number.isNaN(v) ? undefined : v,
                        )
                      }
                    />
                    <NumberField
                      label="Comments"
                      size="small"
                      minValue={0}
                      placeholder="0"
                      value={shot.extractedComments ?? NaN}
                      onChange={(v) =>
                        updateProofMetric(
                          shot.id,
                          "extractedComments",
                          Number.isNaN(v) ? undefined : v,
                        )
                      }
                    />
                    <NumberField
                      label="Reposts"
                      size="small"
                      minValue={0}
                      placeholder="0"
                      value={shot.extractedReposts ?? NaN}
                      onChange={(v) =>
                        updateProofMetric(
                          shot.id,
                          "extractedReposts",
                          Number.isNaN(v) ? undefined : v,
                        )
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Combined OCR Summary & Apply Bar */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body-2-semibold text-text-primary">
                Screenshot Sum ({screenshots.length}):
              </span>
              <Chip variant="caption" color="neutral" className="tabular-nums">
                {combinedTotals.views.toLocaleString()} views
              </Chip>
              <Chip variant="caption" color="neutral" className="tabular-nums">
                {combinedTotals.likes.toLocaleString()} likes
              </Chip>
              <Chip variant="caption" color="neutral" className="tabular-nums">
                {combinedTotals.comments.toLocaleString()} comments
              </Chip>
              <Chip variant="caption" color="neutral" className="tabular-nums">
                {combinedTotals.reposts.toLocaleString()} reposts
              </Chip>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="small"
                leadingIcon={RiAddCircleLine}
                onClick={() => {
                  onApplyTotals(combinedTotals, "add");
                  toast.success("Added screenshot metrics to existing totals");
                }}
              >
                Add to Totals
              </Button>
              <Button
                type="button"
                variant="primary"
                size="small"
                leadingIcon={RiCheckDoubleLine}
                onClick={() => {
                  onApplyTotals(combinedTotals, "replace");
                  toast.success("Applied screenshot totals to Section 3 metrics");
                }}
              >
                Apply Totals to Form
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Inspect Screenshot + Raw OCR Text Modal */}
      <Modal
        isOpen={inspectItem !== null}
        onOpenChange={(open) => {
          if (!open) setInspectItem(null);
        }}
        size="lg"
      >
        {({ close }) =>
          inspectItem ? (
            <>
              <ModalHeader
                icon={RiImageLine}
                title={inspectItem.fileName}
                description={`${formatFileSize(inspectItem.fileSize)} · OCR confidence ${inspectItem.confidence}%${
                  inspectItem.platformGuess
                    ? ` · Detected ${inspectItem.platformGuess}`
                    : ""
                }`}
              />
              <ModalBody>
                <div className="flex flex-col gap-4">
                  <div className="overflow-hidden rounded-2xl border border-separator-border bg-background-secondary-default">
                    <img
                      src={inspectItem.previewDataUrl}
                      alt={inspectItem.fileName}
                      className="max-h-96 w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5 text-text-primary">
                      <RiFileTextLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                      <span className="text-body-2-semibold">Raw OCR Text Detected</span>
                    </div>
                    <pre className="max-h-48 overflow-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 font-mono text-caption-1-regular whitespace-pre-wrap text-text-secondary">
                      {inspectItem.rawOcrText || "No readable text detected in image."}
                    </pre>
                  </div>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button variant="primary" onClick={close}>
                  Close
                </Button>
              </ModalFooter>
            </>
          ) : null
        }
      </Modal>
    </div>
  );
}

