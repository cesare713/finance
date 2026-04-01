/**
 * data/CORPCODE.xml 또는 data/corp.xml → data/corp-codes.json
 */
import { XMLParser } from "fast-xml-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
const outPath = path.join(dataDir, "corp-codes.json");

const candidates = ["CORPCODE.xml", "corp.xml"];
let xmlPath = null;
for (const name of candidates) {
  const p = path.join(dataDir, name);
  if (fs.existsSync(p)) {
    xmlPath = p;
    break;
  }
}

if (!xmlPath) {
  console.error(
    "data/CORPCODE.xml 또는 data/corp.xml 이 필요합니다.\n" +
      "Open DART 고유번호 파일을 data 폴더에 두고 npm run import-corp 를 실행하세요."
  );
  process.exit(1);
}

const xml = fs.readFileSync(xmlPath, "utf-8");
const parser = new XMLParser({ ignoreAttributes: false, trimValues: true });
const doc = parser.parse(xml);
const rawList = doc?.result?.list;
const lists = Array.isArray(rawList) ? rawList : rawList ? [rawList] : [];

const corps = lists.map((row) => ({
  corp_code: String(row.corp_code ?? "").trim(),
  corp_name: String(row.corp_name ?? "").trim(),
  stock_code: String(row.stock_code ?? "").trim() || null,
  modify_date: row.modify_date ? String(row.modify_date).trim() : null,
}));

const valid = corps.filter((c) => c.corp_code && c.corp_name);
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(valid), "utf-8");
console.log(`Wrote ${valid.length} rows → ${outPath}`);
