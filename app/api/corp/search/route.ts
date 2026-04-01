import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type CorpRow = {
  corp_code: string;
  corp_name: string;
  stock_code: string | null;
  modify_date?: string | null;
};

let cache: CorpRow[] | null = null;

function loadCorps(): CorpRow[] {
  if (cache) return cache;
  const file = path.join(process.cwd(), "data", "corp-codes.json");
  if (!fs.existsSync(file)) {
    return [];
  }
  const raw = JSON.parse(fs.readFileSync(file, "utf-8")) as CorpRow[];
  cache = Array.isArray(raw) ? raw : [];
  return cache;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) {
    return NextResponse.json(
      { ok: false, error: "검색어를 입력하세요.", results: [] },
      { status: 400 }
    );
  }

  try {
    const corps = loadCorps();
    if (corps.length === 0) {
      return NextResponse.json({
        ok: false,
        error:
          "기업 목록이 없습니다. data/corp.xml 을 두고 npm run import-corp 를 실행하세요.",
        results: [],
      });
    }

    const lower = q.toLowerCase();
    const max = 40;
    const results: CorpRow[] = [];
    for (const c of corps) {
      if (results.length >= max) break;
      const name = c.corp_name.toLowerCase();
      const code = (c.stock_code ?? "").toLowerCase();
      if (name.includes(lower) || code.includes(lower) || c.corp_code.includes(q)) {
        results.push(c);
      }
    }

    return NextResponse.json({ ok: true, results });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { ok: false, error: "검색 처리 중 오류가 발생했습니다.", results: [] },
      { status: 500 }
    );
  }
}
