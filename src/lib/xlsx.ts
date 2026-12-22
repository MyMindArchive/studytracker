import { strToU8, zipSync, type Zippable } from "fflate";
import type { ChecklistItem, DbNode, PctHistory, Session, StatusHistory } from "../types";
import { CHECKLIST_COLUMNS, NODE_COLUMNS, PCT_COLUMNS, SESSION_COLUMNS, STATUS_COLUMNS, WEEKLY_COLUMNS } from "./csv";
import type { WeeklySummaryRow } from "./stats";

type Cell = string | number | boolean | null;

export interface Sheet {
  name: string;
  columns: string[];
  rows: Cell[][];
}

function sheet<T extends object>(name: string, rows: T[], columns: (keyof T & string)[]): Sheet {
  return { name, columns, rows: rows.map((r) => columns.map((c) => (r[c] ?? null) as Cell)) };
}

export function buildWorkbook(
  nodes: DbNode[],
  sessions: Session[],
  history: PctHistory[],
  weekly: WeeklySummaryRow[],
  checklist: ChecklistItem[] = [],
  statusHistory: StatusHistory[] = [],
): Sheet[] {
  return [
    sheet("Nodes", nodes, NODE_COLUMNS as (keyof DbNode)[]),
    sheet("Sessions", sessions, SESSION_COLUMNS as (keyof Session)[]),
    sheet("PctHistory", history, PCT_COLUMNS as (keyof PctHistory)[]),
    sheet("WeeklySummary", weekly, WEEKLY_COLUMNS as (keyof WeeklySummaryRow)[]),
    sheet("Checklist", checklist.map((i) => ({ ...i, done: i.done ? 1 : 0 })), CHECKLIST_COLUMNS as (keyof ChecklistItem)[]),
    sheet("StatusHistory", statusHistory, STATUS_COLUMNS as (keyof StatusHistory)[]),
  ];
}

/* An .xlsx file is a zip of XML parts. These are the ones a plain table needs (ECMA-376, part 1). */

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const DOC = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";
/** Excel refuses a file with a longer cell. The backup and the CSV files keep the whole text. */
const MAX_TEXT = 32767;

const ENTITY: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
/** Without the control characters that XML has no way to write. */
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ENTITY[c]);

function columnName(i: number): string {
  return (i >= 26 ? columnName(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
}

/** Text is always written as text, so a name like "=1+1" or "007" stays what was typed. */
function cellXml(v: Cell, ref: string): string {
  if (typeof v === "number") return Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : "";
  if (typeof v === "boolean") return `<c r="${ref}" t="b"><v>${v ? 1 : 0}</v></c>`;
  return v === null ? "" : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v.slice(0, MAX_TEXT))}</t></is></c>`;
}

function sheetXml({ columns, rows }: Sheet): string {
  // as wide as the longest value, within reason
  const width = (i: number) => rows.reduce((w, r) => Math.max(w, String(r[i] ?? "").length), columns[i].length) + 2;
  const cols = columns.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(60, Math.max(8, width(i)))}" customWidth="1"/>`);
  const lines = [columns, ...rows].map((r, y) => `<row r="${y + 1}">${r.map((v, x) => cellXml(v, columnName(x) + (y + 1))).join("")}</row>`);
  return (
    `${HEAD}<worksheet xmlns="${MAIN}">` +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    `<cols>${cols.join("")}</cols><sheetData>${lines.join("")}</sheetData></worksheet>`
  );
}

export function workbookBytes(sheets: Sheet[]): Uint8Array {
  const each = (f: (s: Sheet, n: number) => string) => sheets.map((s, i) => f(s, i + 1)).join("");
  const parts: Record<string, string> = {
    "[Content_Types].xml":
      `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/>` +
      `${each((_, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${TYPE}.worksheet+xml"/>`)}</Types>`,
    "_rels/.rels": `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${DOC}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${DOC}"><sheets>${each((s, n) => `<sheet name="${xml(s.name)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels":
      `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${each((_, n) => `<Relationship Id="rId${n}" Type="${DOC}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}` +
      `<Relationship Id="rId${sheets.length + 1}" Type="${DOC}/styles" Target="styles.xml"/></Relationships>`,
    // nothing is styled, but Excel expects the part and its defaults
    "xl/styles.xml":
      `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>` +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  };
  sheets.forEach((s, i) => (parts[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(s)));
  const files: Zippable = {};
  for (const [path, text] of Object.entries(parts)) files[path] = strToU8(text);
  return zipSync(files);
}
