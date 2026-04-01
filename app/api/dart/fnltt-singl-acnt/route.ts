import { NextRequest, NextResponse } from "next/server";
import type { DartApiEnvelope } from "@/lib/dart-types";
import { getOpendartKey, requireOpendartKey } from "@/lib/env";

export const runtime = "nodejs";

const DART_URL = "https://opendart.fss.or.kr/api/fnlttSinglAcnt.json";

export async function GET(req: NextRequest) {
  if (!getOpendartKey()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Open DART API 키가 없습니다. .env.local 또는 Vercel의 OPENDART_API_KEY 를 설정하세요.",
      },
      { status: 503 }
    );
  }

  const corp_code = req.nextUrl.searchParams.get("corp_code")?.trim();
  const bsns_year = req.nextUrl.searchParams.get("bsns_year")?.trim();
  const reprt_code = req.nextUrl.searchParams.get("reprt_code")?.trim() ?? "11011";

  if (!corp_code || !bsns_year) {
    return NextResponse.json(
      { ok: false, error: "corp_code 와 bsns_year 가 필요합니다." },
      { status: 400 }
    );
  }

  try {
    const k = requireOpendartKey();
    const url = new URL(DART_URL);
    url.searchParams.set("crtfc_key", k);
    url.searchParams.set("corp_code", corp_code);
    url.searchParams.set("bsns_year", bsns_year);
    url.searchParams.set("reprt_code", reprt_code);

    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    const data = (await res.json()) as DartApiEnvelope;

    if (data.status !== "000") {
      return NextResponse.json(
        {
          ok: false,
          error: data.message || `Open DART 오류 (코드 ${data.status})`,
          dart: data,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ ok: true, dart: data });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { ok: false, error: "Open DART 요청에 실패했습니다." },
      { status: 502 }
    );
  }
}
