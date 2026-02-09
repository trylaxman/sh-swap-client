"use client";

import { useEffect, useMemo, useState } from "react";
import type { Currency, CurrencyCategory } from "./types";

type Props = {
  open: boolean;
  title?: string;
  selectedId?: string;
  currencies: Currency[];
  onClose: () => void;
  onSelect: (currency: Currency) => void;
};

const CATEGORY_TABS: { key: CurrencyCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "stables", label: "Stables" },
  { key: "gainers", label: "Gainers" },
  { key: "losers", label: "Losers" },
  { key: "new", label: "New" },
];

export default function CurrencySelector({
  open,
  title = "Select a currency",
  selectedId,
  currencies,
  onClose,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CurrencyCategory>("all");

  // Reset local UI when opened
  useEffect(() => {
    if (open) {
      setQuery("");
      setCategory("all");
    }
  }, [open]);

  // ESC to close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const quick = useMemo(() => currencies.slice(0, 3), [currencies]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return currencies
      .filter((c) => {
        if (category === "all") return true;
        return c.category === category;
      })
      .filter((c) => {
        if (!q) return true;
        const hay = `${c.symbol} ${c.name} ${c.chain ?? ""} ${c.tag ?? ""}`.toLowerCase();
        return hay.includes(q);
      });
  }, [currencies, query, category]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* overlay */}
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      {/* panel */}
      <div className="absolute left-1/2 top-1/2 w-[92vw] max-w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white shadow-2xl ring-1 ring-black/10">
        {/* header */}
        <div className="flex items-center justify-between gap-3 px-6 pt-5">
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5"
            aria-label="Back"
          >
            ←
          </button>

          <div className="flex-1 text-left text-xl font-semibold text-black/90">
            {title}
          </div>

          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* search */}
        <div className="px-6 pt-4">
          <div className="flex items-center gap-3 rounded-2xl border border-black/15 px-4 py-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search currency"
              className="w-full bg-transparent text-base outline-none placeholder:text-black/35"
              autoFocus
            />
            <span className="text-black/35">🔎</span>
          </div>
        </div>

        {/* quick chips */}
        <div className="px-6 pt-4">
          <div className="flex flex-wrap gap-3">
            {quick.map((c) => (
              <button
                key={c.id}
                onClick={() => onSelect(c)}
                className={[
                  "flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition",
                  selectedId === c.id
                    ? "border-black/10 bg-black/5 text-black/85"
                    : "border-black/15 bg-white hover:bg-black/[0.03] text-black/70",
                ].join(" ")}
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-black/10 text-xs">
                  {c.iconText ?? c.symbol.slice(0, 1)}
                </span>
                {c.symbol}
              </button>
            ))}
          </div>
        </div>

        {/* category pills */}
        <div className="px-6 pt-4">
          <div className="flex flex-wrap gap-3">
            {CATEGORY_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setCategory(t.key)}
                className={[
                  "rounded-2xl px-4 py-2 text-sm font-medium transition ring-1",
                  category === t.key
                    ? "bg-black/5 text-black/85 ring-black/10"
                    : "bg-white text-black/60 ring-black/15 hover:bg-black/[0.03]",
                ].join(" ")}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* list */}
        <div className="mt-4 max-h-[52vh] overflow-auto border-t border-black/10">
          {filtered.map((c) => {
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                onClick={() => onSelect(c)}
                className={[
                  "w-full px-6 py-4 text-left transition",
                  "hover:bg-black/[0.03]",
                  active ? "bg-indigo-50/60" : "bg-white",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-black/10 text-base font-semibold text-black/70">
                      {c.iconText ?? c.symbol.slice(0, 1)}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <div className="text-lg font-semibold text-black/90">{c.symbol}</div>
                        {c.tag ? (
                          <span className="rounded-md bg-black/10 px-2 py-0.5 text-xs font-semibold text-black/70">
                            {c.tag}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-sm text-black/55">
                        {c.name}
                        {c.chain ? <span className="text-black/40"> • {c.chain}</span> : null}
                      </div>
                    </div>
                  </div>

                  <div className="grid h-9 w-9 place-items-center rounded-full">
                    {active ? (
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500 text-white">
                        ✓
                      </span>
                    ) : (
                      <span className="grid h-9 w-9 place-items-center rounded-full text-black/20">
                        ○
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {filtered.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-black/50">
              No currencies found.
            </div>
          ) : null}
        </div>

        {/* bottom spacing */}
        <div className="h-4" />
      </div>
    </div>
  );
}
