"use client";

import { useMemo, useState } from "react";
import CurrencySelector from "./CurrencySelector";
import { MOCK_CURRENCIES } from "./mockCurrencies";
import type { Currency } from "./types";
import { MOCK_USDT_RATES } from "./mockRates";

type FlowTab = "exchange" | "buy" | "sell";
type Side = "send" | "get";

// Mock costs
const MOCK_FEE_BPS = 30; // 0.30%
const MOCK_SLIPPAGE_BPS = 50; // 0.50%
const TOTAL_BPS = MOCK_FEE_BPS + MOCK_SLIPPAGE_BPS; // applied to output

const bpsToFactor = (bps: number) => 1 - bps / 10_000;

function safeNum(v: string) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function formatAmount(n: number) {
  if (!Number.isFinite(n)) return "";
  if (n === 0) return "";
  // up to 8 decimals like many swap UIs
  return n.toFixed(8).replace(/\.?0+$/, "");
}

function formatUSD(n: number) {
  if (!Number.isFinite(n) || n <= 0) return "";
  return n.toFixed(2);
}

function priceUSDT(symbol: string) {
  return MOCK_USDT_RATES[symbol] ?? 0;
}

export default function SwapWidget() {
  const [tab, setTab] = useState<FlowTab>("exchange");

  const [sendAmount, setSendAmount] = useState<string>("0.1");
  const [getAmount, setGetAmount] = useState<string>("");

  const [sendCurrency, setSendCurrency] = useState<Currency>(MOCK_CURRENCIES[0]); // BTC
  const [getCurrency, setGetCurrency] = useState<Currency>(MOCK_CURRENCIES[1]); // ETH

  const [lastEdited, setLastEdited] = useState<Side>("send");

  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorSide, setSelectorSide] = useState<Side>("send");

  const stepLabel = useMemo(() => "Select pair", []);

  const recalcFromSend = (
    nextSendAmount: string,
    nextSendCur = sendCurrency,
    nextGetCur = getCurrency
  ) => {
    const a = safeNum(nextSendAmount);
    const ps = priceUSDT(nextSendCur.symbol);
    const pg = priceUSDT(nextGetCur.symbol);

    if (!ps || !pg || a <= 0) {
      setGetAmount("");
      return;
    }

    // ideal output before costs
    const idealOut = (a * ps) / pg;

    // apply fee+slippage on output
    const outAfterCosts = idealOut * bpsToFactor(TOTAL_BPS);

    setGetAmount(formatAmount(outAfterCosts));
  };

  const recalcFromGet = (
    nextGetAmount: string,
    nextSendCur = sendCurrency,
    nextGetCur = getCurrency
  ) => {
    const desiredOutAfterCosts = safeNum(nextGetAmount);
    const ps = priceUSDT(nextSendCur.symbol);
    const pg = priceUSDT(nextGetCur.symbol);

    if (!ps || !pg || desiredOutAfterCosts <= 0) {
      setSendAmount("");
      return;
    }

    // reverse costs: desiredOutAfterCosts = idealOut * factor
    const idealOut = desiredOutAfterCosts / bpsToFactor(TOTAL_BPS);

    // idealOut = send * ps / pg  => send = idealOut * pg / ps
    const requiredSend = (idealOut * pg) / ps;

    setSendAmount(formatAmount(requiredSend));
  };

  // compute initial get from default send
  useMemo(() => {
    recalcFromSend(sendAmount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openSelector = (side: Side) => {
    setSelectorSide(side);
    setSelectorOpen(true);
  };

  const selectedId = selectorSide === "send" ? sendCurrency.id : getCurrency.id;

  const onSelectCurrency = (c: Currency) => {
    const nextSendCur = selectorSide === "send" ? c : sendCurrency;
    const nextGetCur = selectorSide === "get" ? c : getCurrency;

    if (selectorSide === "send") setSendCurrency(c);
    else setGetCurrency(c);

    setSelectorOpen(false);

    // recompute based on lastEdited side
    if (lastEdited === "send") {
      recalcFromSend(sendAmount, nextSendCur, nextGetCur);
    } else {
      recalcFromGet(getAmount, nextSendCur, nextGetCur);
    }
  };

  const handleSwapSides = () => {
    const nextSendCurrency = getCurrency;
    const nextGetCurrency = sendCurrency;

    const nextSendAmount = getAmount;
    const nextGetAmount = sendAmount;

    setSendCurrency(nextSendCurrency);
    setGetCurrency(nextGetCurrency);

    //setSendAmount(nextSendAmount);
    //setGetAmount(nextGetAmount);

    setSelectorOpen(false);
    setLastEdited("send");

    // ensure consistent values after swap
    recalcFromSend(nextSendAmount, nextSendCurrency, nextGetCurrency);
  };

  // Live rate: 1 send = X get (no costs, just price ratio)
  const liveRate = useMemo(() => {
    const ps = priceUSDT(sendCurrency.symbol);
    const pg = priceUSDT(getCurrency.symbol);
    if (!ps || !pg) return "";
    return formatAmount(ps / pg);
  }, [sendCurrency.symbol, getCurrency.symbol]);

  // Approx USD value for the "send" unit (USDT ~ USD)
  const approxUsd = useMemo(() => {
    const ps = priceUSDT(sendCurrency.symbol);
    if (!ps) return "";
    return ps.toFixed(2);
  }, [sendCurrency.symbol]);

  const sendUsd = useMemo(() => {
    const ps = priceUSDT(sendCurrency.symbol);
    const a = safeNum(sendAmount);
    return ps && a > 0 ? ps * a : 0;
  }, [sendAmount, sendCurrency.symbol]);

  const getUsd = useMemo(() => {
    const pg = priceUSDT(getCurrency.symbol);
    const b = safeNum(getAmount);
    return pg && b > 0 ? pg * b : 0;
  }, [getAmount, getCurrency.symbol]);

  // Estimated fee in USDT: (idealOut - outAfterCosts) converted to USDT
  const estimatedFeeUsd = useMemo(() => {
    const ps = priceUSDT(sendCurrency.symbol);
    const pg = priceUSDT(getCurrency.symbol);
    const a = safeNum(sendAmount);
    if (!ps || !pg || a <= 0) return 0;

    const idealOut = (a * ps) / pg;
    const outAfterCosts = idealOut * bpsToFactor(TOTAL_BPS);
    const feeOutToken = Math.max(idealOut - outAfterCosts, 0);

    return feeOutToken * pg;
  }, [sendAmount, sendCurrency.symbol, getCurrency.symbol]);

  return (
    <div className="w-full max-w-[420px]">
      {/* widget card */}
      <div className="rounded-3xl bg-white/80 shadow-xl shadow-black/10 ring-1 ring-black/5 backdrop-blur">
        {/* tabs */}
        <div className="grid grid-cols-3 gap-2 p-3">
          <TabButton active={tab === "exchange"} onClick={() => setTab("exchange")}>
            Exchange
          </TabButton>
          <TabButton active={tab === "buy"} onClick={() => setTab("buy")}>
            Buy
          </TabButton>
          <TabButton active={tab === "sell"} onClick={() => setTab("sell")}>
            Sell
          </TabButton>
        </div>

        <div className="px-5 pb-6">
          {/* step header */}
          <div className="flex items-center justify-between pt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-indigo-600">1/4</span>
              <h2 className="text-xl font-semibold text-black/90">{stepLabel}</h2>
            </div>
            <button
              className="grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white text-black/60 hover:bg-black/5"
              aria-label="Help"
            >
              ?
            </button>
          </div>

          {/* stepper line */}
          <div className="mt-3 flex gap-3">
            <div className="h-1.5 flex-1 rounded-full bg-indigo-600/70" />
            <div className="h-1.5 flex-1 rounded-full bg-black/10" />
            <div className="h-1.5 flex-1 rounded-full bg-black/10" />
            <div className="h-1.5 flex-1 rounded-full bg-black/10" />
          </div>

          {/* form card */}
          <div className="mt-5 rounded-2xl border border-black/10 bg-white p-4">
            <div className="space-y-3">
              <TokenRow
                label="You send"
                currency={sendCurrency}
                value={sendAmount}
                subValue={sendUsd > 0 ? `≈ $${formatUSD(sendUsd)}` : ""}
                onChange={(v) => {
                  setLastEdited("send");
                  setSendAmount(v);
                  recalcFromSend(v);
                }}
                onPickCurrency={() => openSelector("send")}
              />

              <div className="relative py-1">
                <div className="h-px w-full bg-black/10" />
                <button
                  onClick={handleSwapSides}
                  type="button"
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/10 bg-white px-3 py-2 text-black/60 shadow-sm hover:bg-black/5"
                  aria-label="Swap tokens"
                >
                  ↑↓
                </button>
              </div>

              <TokenRow
                label="You get"
                currency={getCurrency}
                value={getAmount}
                subValue={getUsd > 0 ? `≈ $${formatUSD(getUsd)}` : ""}
                onChange={(v) => {
                  setLastEdited("get");
                  setGetAmount(v);
                  recalcFromGet(v);
                }}
                onPickCurrency={() => openSelector("get")}
              />
            </div>
          </div>

          {/* live rate */}
          <p className="mt-3 text-xs text-black/50">
            1 {sendCurrency.symbol} ={" "}
            <span className="font-medium text-black/70">
              {liveRate} {getCurrency.symbol}
            </span>{" "}
            {approxUsd ? `(~$${approxUsd} USD)` : null}
          </p>

          {/* total estimated fee */}
          <p className="mt-2 text-xs text-black/45">
            Total estimated fee (incl. slippage):{" "}
            <span className="font-medium text-black/70">${formatUSD(estimatedFeeUsd)}</span>{" "}
            <span className="text-black/35">
              ({(MOCK_FEE_BPS / 100).toFixed(2)}% fee + {(MOCK_SLIPPAGE_BPS / 100).toFixed(2)}%
              slippage)
            </span>
          </p>

          {/* CTA */}
          <button className="mt-4 w-full rounded-full bg-emerald-300 px-5 py-3.5 text-sm font-semibold text-black/80 shadow-sm hover:brightness-95 active:brightness-90">
            Next step
          </button>
        </div>
      </div>

      <CurrencySelector
        open={selectorOpen}
        selectedId={selectedId}
        currencies={MOCK_CURRENCIES}
        onClose={() => setSelectorOpen(false)}
        onSelect={onSelectCurrency}
      />
    </div>
  );
}

function TabButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "rounded-2xl px-3 py-3 text-sm font-medium transition",
        active
          ? "bg-white text-black/90 shadow-sm ring-1 ring-black/5"
          : "bg-black/5 text-black/60 hover:bg-black/10",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function TokenRow({
  label,
  currency,
  value,
  subValue,
  onChange,
  onPickCurrency,
}: {
  label: string;
  currency: { symbol: string; name: string; tag?: string; iconText?: string };
  value: string;
  subValue?: string;
  onChange: (v: string) => void;
  onPickCurrency: () => void;
}) {
  const handleChange = (next: string) => {
    const cleaned = next.replace(/,/g, ".");
    if (cleaned === "") return onChange("");
    if (!/^\d*\.?\d*$/.test(cleaned)) return;
    onChange(cleaned);
  };

  return (
    <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3">
      <div className="text-xs text-black/45">{label}</div>

      <div className="mt-2 flex items-center justify-between gap-3">
        <button
          onClick={onPickCurrency}
          type="button"
          className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-black/5 hover:bg-black/[0.03]"
        >
          <div className="grid h-8 w-8 place-items-center rounded-full bg-black/10 text-xs font-semibold text-black/60">
            {currency.iconText ?? currency.symbol.slice(0, 1)}
          </div>

          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-black/85">{currency.symbol}</span>
              <span className="text-xs text-black/45">▾</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-black/45">{currency.name}</span>
              {currency.tag ? (
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                  {currency.tag}
                </span>
              ) : null}
            </div>
          </div>
        </button>

        <div className="text-right">
          <input
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            inputMode="decimal"
            placeholder="0"
            className="w-full bg-transparent text-right text-lg font-semibold text-black/85 outline-none placeholder:text-black/30"
          />
          {subValue ? (
            <div className="mt-0.5 text-xs text-black/40">{subValue}</div>
          ) : (
            <div className="mt-0.5 text-xs text-transparent">.</div>
          )}
        </div>
      </div>
    </div>
  );
}
