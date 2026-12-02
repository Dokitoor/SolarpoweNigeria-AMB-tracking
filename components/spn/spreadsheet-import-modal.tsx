"use client";

import { useMemo, useState } from "react";
import {
  RiCheckLine,
  RiDownload2Line,
  RiFileExcel2Line,
  RiGoogleFill,
  RiLinkM,
  RiSettings3Line,
  RiUploadCloud2Line,
} from "@remixicon/react";
import * as XLSX from "xlsx";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Radio, RadioGroup } from "@/components/base/radio/radio";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { toast } from "@/components/base/toast/toast";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import type { SubmittedReport } from "@/lib/report-schema";
import {
  FIELD_TARGETS,
  autoDetectColumnMapping,
  buildGoogleFormsTemplateCsv,
  extractSheetData,
  mapRowsToReports,
  parseCsvString,
  type ColumnMapping,
  type MappableFieldKey,
  type ParsedSpreadsheet,
} from "@/lib/spreadsheet-import";

export interface SpreadsheetImportModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onImportReports: (
    imported: SubmittedReport[],
    mode: "append" | "replace-samples",
  ) => void;
}

const UNMAPPED_KEY = "__unmapped__";

export function SpreadsheetImportModal({
  isOpen,
  onOpenChange,
  onImportReports,
}: SpreadsheetImportModalProps) {
  const [sourceLabel, setSourceLabel] = useState<string>("");
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [parsed, setParsed] = useState<ParsedSpreadsheet | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [showMappingEditor, setShowMappingEditor] = useState(false);

  const [sheetUrl, setSheetUrl] = useState("");
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [importMode, setImportMode] = useState<"append" | "replace-samples">(
    "replace-samples",
  );
  const mappingFade = useScrollFade();

  const resetLoaded = () => {
    setSourceLabel("");
    setWorkbook(null);
    setParsed(null);
    setMapping(null);
    setShowMappingEditor(false);
    setUrlError(null);
  };

  const applyParsedSpreadsheet = (
    nextParsed: ParsedSpreadsheet,
    label: string,
    wb: XLSX.WorkBook | null = null,
  ) => {
    if (nextParsed.headers.length === 0 || nextParsed.rows.length === 0) {
      toast.error("No data rows found in spreadsheet", {
        description:
          "Make sure the first row has column headers and at least one response row.",
      });
      return;
    }
    setWorkbook(wb);
    setParsed(nextParsed);
    setMapping(autoDetectColumnMapping(nextParsed.headers));
    setSourceLabel(label);
    toast.success(`Loaded ${nextParsed.rows.length} rows from ${label}`);
  };

  const handleFileComplete = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array", cellDates: true });
      const data = extractSheetData(wb);
      applyParsedSpreadsheet(data, file.name, wb);
    } catch {
      toast.error("Could not read spreadsheet file", {
        description: "Verify the file is a valid .xlsx, .xls, or .csv export.",
      });
    }
  };

  const handleSheetChange = (sheetName: string) => {
    if (!workbook) return;
    const data = extractSheetData(workbook, sheetName);
    setParsed(data);
    setMapping(autoDetectColumnMapping(data.headers));
  };

  const handleFetchGoogleSheet = async () => {
    setUrlError(null);
    if (!sheetUrl.trim()) {
      setUrlError("Paste a Google Sheets URL first.");
      return;
    }
    setFetchingUrl(true);
    try {
      const res = await fetch("/api/import-google-sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: sheetUrl }),
      });
      const json = (await res.json()) as {
        csvText?: string;
        sheetId?: string;
        error?: string;
      };
      if (!res.ok || !json.csvText) {
        setUrlError(json.error ?? "Unable to import this Google Sheet.");
        return;
      }
      const data = parseCsvString(json.csvText);
      applyParsedSpreadsheet(
        data,
        `Google Sheet (${json.sheetId?.slice(0, 8) ?? "linked"})`,
      );
    } catch {
      setUrlError("Network error while fetching the Google Sheet.");
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = buildGoogleFormsTemplateCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spn-google-form-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const mappedReports = useMemo(() => {
    if (!parsed || !mapping) return [];
    return mapRowsToReports(parsed.rows, mapping);
  }, [parsed, mapping]);

  const matchedFieldCount = useMemo(() => {
    if (!mapping) return 0;
    return Object.values(mapping).filter(Boolean).length;
  }, [mapping]);

  const updateMapping = (key: MappableFieldKey, col: string) => {
    if (!mapping) return;
    setMapping({
      ...mapping,
      [key]: col === UNMAPPED_KEY ? "" : col,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) resetLoaded();
        onOpenChange(open);
      }}
      size="xl"
    >
      {({ close }) => (
        <>
          <ModalHeader
            icon={RiFileExcel2Line}
            title="Import Google Forms Spreadsheet"
            description="Upload an Excel (.xlsx/.csv) response export from Google Forms or paste a shared Google Sheets link to populate the dashboard."
          />
          <ModalBody>
            <div className="flex flex-col gap-5 py-1">
              {!parsed || !mapping ? (
                <Tabs defaultSelectedKey="upload">
                  <TabList aria-label="Import source">
                    <Tab id="upload" icon={RiUploadCloud2Line}>
                      Upload Excel / CSV
                    </Tab>
                    <Tab id="google-url" icon={RiGoogleFill}>
                      Google Sheets URL
                    </Tab>
                  </TabList>

                  <TabPanel id="upload" className="flex flex-col gap-4 pt-2">
                    <FileUpload
                      allowedExtensions={["xlsx", "xls", "csv"]}
                      maxBytes={15 * 1024 * 1024}
                      onUploadComplete={handleFileComplete}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2lg border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
                      <span className="text-body-2-regular text-text-secondary">
                        In Google Sheets, go to{" "}
                        <strong className="text-text-primary">
                          File → Download → Microsoft Excel (.xlsx)
                        </strong>{" "}
                        or{" "}
                        <strong className="text-text-primary">CSV</strong>.
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        leadingIcon={RiDownload2Line}
                        onClick={handleDownloadTemplate}
                      >
                        Download Template CSV
                      </Button>
                    </div>
                  </TabPanel>

                  <TabPanel id="google-url" className="flex flex-col gap-4 pt-2">
                    <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
                      <Input
                        label="Google Sheets URL"
                        type="url"
                        placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit"
                        leadingIcon={RiLinkM}
                        value={sheetUrl}
                        onChange={(val) => {
                          setSheetUrl(val);
                          if (urlError) setUrlError(null);
                        }}
                        isInvalid={Boolean(urlError)}
                        errorMessage={urlError ?? undefined}
                        hint='Make sure the sheet sharing permission is set to "Anyone with the link can view".'
                      />
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="primary"
                          disabled={fetchingUrl}
                          onClick={handleFetchGoogleSheet}
                        >
                          {fetchingUrl ? "Fetching Sheet..." : "Fetch Google Sheet"}
                        </Button>
                      </div>
                    </div>
                  </TabPanel>
                </Tabs>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Loaded Spreadsheet Summary Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip variant="bold" color="lime" className="gap-1">
                        <RiCheckLine className="size-3.5" aria-hidden />
                        <span>{sourceLabel}</span>
                      </Chip>
                      <Chip variant="caption" color="neutral" className="tabular-nums">
                        {mappedReports.length} valid reports
                      </Chip>
                      <Chip variant="caption" color="blue" className="tabular-nums">
                        {matchedFieldCount}/{FIELD_TARGETS.length} columns auto-mapped
                      </Chip>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {parsed.sheetNames.length > 1 ? (
                        <Select
                          aria-label="Select worksheet"
                          size="sm"
                          selectedKey={parsed.activeSheet}
                          onSelectionChange={(k) =>
                            k && handleSheetChange(String(k))
                          }
                          className="w-44"
                        >
                          {parsed.sheetNames.map((name) => (
                            <SelectItem key={name} id={name} textValue={name}>
                              {name}
                            </SelectItem>
                          ))}
                        </Select>
                      ) : null}

                      <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        leadingIcon={RiSettings3Line}
                        onClick={() => setShowMappingEditor((v) => !v)}
                      >
                        {showMappingEditor ? "Hide Mapping" : "Adjust Columns"}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        onClick={resetLoaded}
                      >
                        Choose Another
                      </Button>
                    </div>
                  </div>

                  {/* Optional Column Mapping Editor */}
                  {showMappingEditor ? (
                    <div className="relative overflow-hidden rounded-2xl border border-separator-border bg-background-secondary-default/60">
                      <div
                        onScroll={mappingFade.onScroll}
                        className="grid max-h-64 grid-cols-1 gap-3 overflow-y-auto overscroll-contain p-4 sm:grid-cols-2"
                      >
                        {FIELD_TARGETS.map((spec) => (
                          <Select
                            key={spec.key}
                            label={spec.label}
                            size="sm"
                            selectedKey={mapping[spec.key] || UNMAPPED_KEY}
                            onSelectionChange={(k) =>
                              updateMapping(
                                spec.key,
                                k ? String(k) : UNMAPPED_KEY,
                              )
                            }
                          >
                            <SelectItem id={UNMAPPED_KEY} textValue="Not mapped">
                              — Not mapped —
                            </SelectItem>
                            {parsed.headers.map((header) => (
                              <SelectItem key={header} id={header} textValue={header}>
                                {header}
                              </SelectItem>
                            ))}
                          </Select>
                        ))}
                      </div>
                      <ScrollFade
                        progress={mappingFade.progress}
                        surfaceClassName="from-background-secondary-default"
                      />
                    </div>
                  ) : null}

                  {/* Live Preview of Mapped Rows */}
                  <div className="flex flex-col gap-2">
                    <span className="text-body-2-semibold text-text-primary">
                      Preview (first {Math.min(5, mappedReports.length)} of{" "}
                      {mappedReports.length} rows)
                    </span>
                    <div className="overflow-hidden rounded-2xl border border-separator-border">
                      <Table size="sm" aria-label="Spreadsheet import preview">
                        <TableHeader>
                          <TableColumn isRowHeader>Ambassador</TableColumn>
                          <TableColumn>State</TableColumn>
                          <TableColumn>Theme</TableColumn>
                          <TableColumn>Posts</TableColumn>
                          <TableColumn>Views</TableColumn>
                          <TableColumn>Likes</TableColumn>
                          <TableColumn>Comments</TableColumn>
                        </TableHeader>
                        <TableBody
                          renderEmptyState={() => (
                            <div className="py-6 text-center text-body-2-regular text-text-tertiary">
                              No mappable rows found — click Adjust Columns to map Full Name or Email.
                            </div>
                          )}
                        >
                          {mappedReports.slice(0, 5).map((r) => (
                            <TableRow key={r.id}>
                              <TableCell>{r.fullName}</TableCell>
                              <TableCell>{r.stateOfResidence}</TableCell>
                              <TableCell>{r.mainTheme}</TableCell>
                              <TableCell className="tabular-nums">
                                {(r.totalPosts ?? 0).toLocaleString()}
                              </TableCell>
                              <TableCell className="tabular-nums">
                                {(r.totalViews ?? 0).toLocaleString()}
                              </TableCell>
                              <TableCell className="tabular-nums">
                                {(r.totalLikes ?? 0).toLocaleString()}
                              </TableCell>
                              <TableCell className="tabular-nums">
                                {(r.totalComments ?? 0).toLocaleString()}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <Divider />

                  {/* Import Mode */}
                  <div className="flex flex-col gap-2">
                    <span className="text-body-2-semibold text-text-primary">
                      Import Behavior
                    </span>
                    <RadioGroup
                      aria-label="Import behavior"
                      value={importMode}
                      onChange={(val) =>
                        setImportMode(val as "append" | "replace-samples")
                      }
                      className="flex flex-col gap-2 sm:flex-row sm:gap-6"
                    >
                      <Radio value="replace-samples">
                        Replace starter sample rows (keep your own submitted reports)
                      </Radio>
                      <Radio value="append">Append to all existing rows</Radio>
                    </RadioGroup>
                  </div>
                </div>
              )}
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            {parsed && mapping ? (
              <Button
                variant="primary"
                disabled={mappedReports.length === 0}
                onClick={() => {
                  onImportReports(mappedReports, importMode);
                  close();
                }}
              >
                Import {mappedReports.length} Report
                {mappedReports.length === 1 ? "" : "s"}
              </Button>
            ) : null}
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
