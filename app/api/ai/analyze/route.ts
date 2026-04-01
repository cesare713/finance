import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import {
  getAnthropicKey,
  getAnthropicModel,
  requireAnthropicKey,
} from "@/lib/env";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `당신은 한국 상장사 재무제표를 비전문가도 이해하도록 설명하는 재무 분석 도우미입니다.
규칙:
- 한국어로만 답합니다.
- 투자 권유·매수·매도·목표주가 등 구체적 투자 조언은 하지 않습니다.
- 수치는 가능하면 '억 원', '조 원' 등 읽기 쉬운 단위로 환산해 설명합니다.
- 재무상태표·손익의 흐름, 전년 대비 변화, 연결(CFS) vs 별도(OFS) 차이가 있으면 짧게 짚어줍니다.
- 데이터에 없는 내용은 추측하지 않습니다.`;

export async function POST(req: NextRequest) {
  if (!getAnthropicKey()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Anthropic API 키가 없습니다. .env.local 또는 Vercel의 ANTHROPIC_API_KEY 를 설정하세요.",
      },
      { status: 503 }
    );
  }

  let body: { payload?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "잘못된 JSON 입니다." }, { status: 400 });
  }

  const payload = body.payload;
  if (payload == null) {
    return NextResponse.json({ ok: false, error: "payload 가 필요합니다." }, { status: 400 });
  }

  const userText =
    typeof payload === "string"
      ? payload
      : JSON.stringify(payload, null, 2);

  const userMessage = `아래는 Open DART 단일회사 주요계정 API(JSON)입니다. 초등학생 부모도 이해할 수 있는 수준으로 요약·해석해 주세요.\n\n${userText}`;

  try {
    const client = new Anthropic({ apiKey: requireAnthropicKey() });
    const msg = await client.messages.create({
      model: getAnthropicModel(),
      max_tokens: 8192,
      system: SYSTEM,
      messages: [{ role: "user", content: userMessage }],
    });

    let analysis = "";
    for (const block of msg.content) {
      if (block.type === "text") analysis += block.text;
    }
    analysis = analysis.trim();
    return NextResponse.json({ ok: true, analysis });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "Claude API 호출 실패";
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
