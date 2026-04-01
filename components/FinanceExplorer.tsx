"use client";

import { parseDartAmount, formatKrw } from "@/lib/amount";
import type { FnlttSinglAcntRow } from "@/lib/dart-types";
import { useCallback, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type CorpHit = {
  corp_code: string;
  corp_name: string;
  stock_code: string | null;
};

const REPRT_OPTIONS = [
  { value: "11011", label: "사업보고서" },
  { value: "11012", label: "반기보고서" },
  { value: "11013", label: "1분기보고서" },
  { value: "11014", label: "3분기보고서" },
];

const YEAR_MIN = 2015;
const YEAR_MAX = 2026;
const YEAR_OPTIONS: number[] = [];
for (let y = YEAR_MAX; y >= YEAR_MIN; y -= 1) {
  YEAR_OPTIONS.push(y);
}

function chartRows(rows: FnlttSinglAcntRow[]) {
  return rows
    .map((r) => {
      const cur = parseDartAmount(r.thstrm_amount);
      const prev = parseDartAmount(r.frmtrm_amount);
      if (cur == null && prev == null) return null;
      return {
        name: r.account_nm,
        당기: cur ?? 0,
        전기: prev ?? 0,
      };
    })
    .filter(Boolean) as { name: string; 당기: number; 전기: number }[];
}

export default function FinanceExplorer() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<CorpHit[]>([]);
  const [searchErr, setSearchErr] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const [corp, setCorp] = useState<CorpHit | null>(null);
  const defaultYear = Math.min(YEAR_MAX, Math.max(YEAR_MIN, new Date().getFullYear() - 1));
  const [year, setYear] = useState(String(defaultYear));
  const [reprt, setReprt] = useState("11011");
  const [fsDiv, setFsDiv] = useState<"CFS" | "OFS">("CFS");
  const [sjTab, setSjTab] = useState<"BS" | "IS">("BS");

  const [dartList, setDartList] = useState<FnlttSinglAcntRow[] | null>(null);
  const [dartMeta, setDartMeta] = useState<{ message?: string } | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [loadingDart, setLoadingDart] = useState(false);

  const [aiOut, setAiOut] = useState<string | null>(null);
  const [aiErr, setAiErr] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const search = useCallback(async () => {
    setSearchErr(null);
    setSearching(true);
    try {
      const res = await fetch(
        `/api/corp/search?q=${encodeURIComponent(q.trim())}`
      );
      const data = await res.json();
      if (!data.ok) {
        setHits([]);
        setSearchErr(data.error ?? "검색 실패");
        return;
      }
      setHits(data.results ?? []);
      if ((data.results ?? []).length === 0) {
        setSearchErr("결과가 없습니다.");
      }
    } catch {
      setHits([]);
      setSearchErr("네트워크 오류");
    } finally {
      setSearching(false);
    }
  }, [q]);

  const loadDart = useCallback(async () => {
    if (!corp) return;
    setLoadErr(null);
    setDartList(null);
    setDartMeta(null);
    setAiOut(null);
    setAiErr(null);
    setLoadingDart(true);
    try {
      const params = new URLSearchParams({
        corp_code: corp.corp_code,
        bsns_year: year,
        reprt_code: reprt,
      });
      const res = await fetch(`/api/dart/fnltt-singl-acnt?${params}`);
      const data = await res.json();
      if (!data.ok) {
        setLoadErr(data.error ?? "불러오기 실패");
        return;
      }
      const list = data.dart?.list as FnlttSinglAcntRow[] | undefined;
      setDartList(Array.isArray(list) ? list : []);
      setDartMeta({ message: data.dart?.message });
    } catch {
      setLoadErr("네트워크 오류");
    } finally {
      setLoadingDart(false);
    }
  }, [corp, year, reprt]);

  const filtered = useMemo(() => {
    if (!dartList) return [];
    return dartList.filter((r) => r.fs_div === fsDiv && r.sj_div === sjTab);
  }, [dartList, fsDiv, sjTab]);

  const chartData = useMemo(() => chartRows(filtered), [filtered]);

  const runAi = useCallback(async () => {
    if (!corp || !dartList?.length) return;
    setAiErr(null);
    setAiOut(null);
    setAiLoading(true);
    const payload = {
      회사: corp.corp_name,
      corp_code: corp.corp_code,
      stock_code: corp.stock_code,
      사업연도: year,
      보고서코드: reprt,
      연결구분_차트기준: fsDiv,
      재무제표구분: sjTab,
      계정목록: filtered,
    };
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload }),
      });
      const data = await res.json();
      if (!data.ok) {
        setAiErr(data.error ?? "분석 실패");
        return;
      }
      setAiOut(data.analysis ?? "");
    } catch {
      setAiErr("네트워크 오류");
    } finally {
      setAiLoading(false);
    }
  }, [corp, dartList, year, reprt, fsDiv, sjTab, filtered]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          재무 데이터 시각화 분석
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          누구나 쉽게 이해할 수 있는 기업 재무 정보 분석 서비스
        </p>
      </header>

      <section className="rounded-2xl border-2 border-zinc-200 bg-white p-8 shadow-md dark:border-zinc-700 dark:bg-zinc-950">
        <div className="space-y-8">
          <div>
            <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              1. 기업 검색 (고유번호)
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                className="min-w-[200px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-teal-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                placeholder="회사명 또는 종목코드"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && search()}
              />
              <button
                type="button"
                onClick={search}
                disabled={searching}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {searching ? "검색 중…" : "검색"}
              </button>
            </div>
            {searchErr && (
              <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
                {searchErr}
              </p>
            )}
            {hits.length > 0 && (
              <ul className="mt-4 max-h-48 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
                {hits.map((h) => (
                  <li key={h.corp_code}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                      onClick={() => {
                        setCorp(h);
                        setDartList(null);
                        setLoadErr(null);
                        setAiOut(null);
                      }}
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {h.corp_name}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {h.stock_code ? `${h.stock_code} · ` : ""}
                        {h.corp_code}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {corp && (
              <p className="mt-3 text-sm text-teal-700 dark:text-teal-400">
                선택됨: <strong>{corp.corp_name}</strong> (고유번호{" "}
                {corp.corp_code})
              </p>
            )}
          </div>

          <div className="border-t border-zinc-100 pt-8 dark:border-zinc-800">
            <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              2. 사업연도
            </h2>
            <label className="inline-block text-sm text-zinc-600 dark:text-zinc-400">
              <span className="mb-2 block font-medium text-zinc-800 dark:text-zinc-200">
                연도 선택 (2015–{YEAR_MAX}년)
              </span>
              <select
                className="min-w-[200px] rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 shadow-sm dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}년
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="border-t border-zinc-100 pt-8 dark:border-zinc-800">
            <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              3. 보고서 타입
            </h2>
            <label className="inline-block text-sm text-zinc-600 dark:text-zinc-400">
              <span className="mb-2 block font-medium text-zinc-800 dark:text-zinc-200">
                보고서 종류
              </span>
              <select
                className="min-w-[240px] rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 shadow-sm dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                value={reprt}
                onChange={(e) => setReprt(e.target.value)}
              >
                {REPRT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="mt-10 border-t border-zinc-200 pt-8 dark:border-zinc-700">
        {!corp && (
          <p className="text-sm text-zinc-500">
            주요계정을 불러오려면 위에서 기업을 선택하세요.
          </p>
        )}
        {corp && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end gap-3">
                <button
                  type="button"
                  onClick={loadDart}
                  disabled={loadingDart}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  {loadingDart ? "불러오는 중…" : "Open DART에서 불러오기"}
                </button>
            </div>
            {loadErr && (
              <p className="text-sm text-red-600 dark:text-red-400">{loadErr}</p>
            )}
            {dartList && dartList.length === 0 && !loadErr && (
              <p className="text-sm text-zinc-500">해당 조건의 목록이 없습니다.</p>
            )}
            {dartList && dartList.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["CFS", "연결"],
                      ["OFS", "별도"],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setFsDiv(v)}
                      className={`rounded-full px-3 py-1 text-sm ${
                        fsDiv === v
                          ? "bg-teal-600 text-white"
                          : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <span className="mx-2 hidden sm:inline" />
                  {(
                    [
                      ["BS", "재무상태표"],
                      ["IS", "손익계산서"],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSjTab(v)}
                      className={`rounded-full px-3 py-1 text-sm ${
                        sjTab === v
                          ? "bg-zinc-900 text-white dark:bg-teal-700"
                          : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="h-80 w-full min-h-[280px]">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        margin={{ top: 8, right: 8, left: 8, bottom: 64 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis
                          dataKey="name"
                          interval={0}
                          angle={-35}
                          textAnchor="end"
                          height={80}
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis
                          tickFormatter={(v) => {
                            const abs = Math.abs(Number(v));
                            if (abs >= 1e12) return `${(v / 1e12).toFixed(1)}조`;
                            if (abs >= 1e8) return `${(v / 1e8).toFixed(0)}억`;
                            return formatKrw(Number(v));
                          }}
                          width={56}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip
                          formatter={(value) =>
                            formatKrw(
                              typeof value === "number" ? value : Number(value)
                            )
                          }
                          contentStyle={{ fontSize: 12 }}
                        />
                        <Legend />
                        <Bar dataKey="당기" fill="#0d9488" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="전기" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="flex h-full items-center justify-center text-sm text-zinc-500">
                      이 구분에서 표시할 숫자 계정이 없습니다.
                    </p>
                  )}
                </div>

                <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-50 dark:bg-zinc-900">
                      <tr>
                        <th className="px-3 py-2">계정</th>
                        <th className="px-3 py-2">당기</th>
                        <th className="px-3 py-2">전기</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((r) => (
                        <tr
                          key={`${r.ord}-${r.account_nm}-${r.thstrm_dt}`}
                          className="border-t border-zinc-100 dark:border-zinc-800"
                        >
                          <td className="px-3 py-2 font-medium">{r.account_nm}</td>
                          <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                            {r.thstrm_amount}
                          </td>
                          <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                            {r.frmtrm_amount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={runAi}
                    disabled={aiLoading || filtered.length === 0}
                    className="rounded-lg border border-teal-600 bg-teal-50 px-4 py-2 text-sm font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-500 dark:bg-teal-950 dark:text-teal-100 dark:hover:bg-teal-900"
                  >
                    {aiLoading ? "Claude 분석 중…" : "AI로 쉬운 해설 받기"}
                  </button>
                  {dartMeta?.message && (
                    <span className="text-xs text-zinc-400">{dartMeta.message}</span>
                  )}
                </div>
              </>
            )}
          </div>
        )}
        </div>
      </section>

      {(aiOut || aiErr) && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-3 text-lg font-medium text-zinc-900 dark:text-zinc-100">
            AI 해설
          </h2>
          {aiErr && (
            <p className="text-sm text-red-600 dark:text-red-400">{aiErr}</p>
          )}
          {aiOut && (
            <div className="max-w-none whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
              {aiOut}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
