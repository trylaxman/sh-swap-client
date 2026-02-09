"use client";

import { useMemo, useState } from "react";
import CurrencySelector from "./CurrencySelector";
import { MOCK_CURRENCIES } from "./mockCurrencies";
import type { Currency } from "./types";
import { MOCK_USDT_RATES } from "./mockRates";

export type SwapStep = 1 | 2 | 3 | 4;

export type SwapDraft = {
    step: SwapStep;

    sendCurrency: Currency;
    getCurrency: Currency;

    sendAmount: string;
    getAmount: string;

    address: string;

    rateMode: "floating" | "fixed";
};

type Props = {
    swapId?: string;
    draft: SwapDraft;
    onDraftChange: (patch: Partial<SwapDraft>) => void;

    // Step transitions
    onCreateSwap: () => void;              // called when finishing step 1 with no swapId
    onNavigateStep: (step: SwapStep) => void; // called when swapId exists and we move steps
};

const MOCK_FEE_BPS = 30; // 0.30%
const MOCK_SLIPPAGE_BPS = 50; // 0.50%
const TOTAL_BPS = MOCK_FEE_BPS + MOCK_SLIPPAGE_BPS;

const bpsToFactor = (bps: number) => 1 - bps / 10_000;

function safeNum(v: string) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
}

function formatAmount(n: number) {
    if (!Number.isFinite(n) || n === 0) return "";
    return n.toFixed(8).replace(/\.?0+$/, "");
}

function formatUSD(n: number) {
    if (!Number.isFinite(n) || n <= 0) return "";
    return n.toFixed(2);
}

function priceUSDT(symbol: string) {
    return MOCK_USDT_RATES[symbol] ?? 0;
}

export default function SwapWidget({ swapId, draft, onDraftChange, onCreateSwap, onNavigateStep }: Props) {
    const stepLabel = useMemo(() => {
        if (draft.step === 1) return "Select pair";
        if (draft.step === 2) return "Enter address";
        if (draft.step === 3) return "Confirm";
        return "Processing";
    }, [draft.step]);

    // --- Conversion (fee+slippage applied to output) ---
    const recalcFromSend = (nextSendAmount: string, nextSendCur = draft.sendCurrency, nextGetCur = draft.getCurrency) => {
        const a = safeNum(nextSendAmount);
        const ps = priceUSDT(nextSendCur.symbol);
        const pg = priceUSDT(nextGetCur.symbol);

        if (!ps || !pg || a <= 0) {
            onDraftChange({ getAmount: "" });
            return;
        }

        const idealOut = (a * ps) / pg;
        const outAfterCosts = idealOut * bpsToFactor(TOTAL_BPS);

        onDraftChange({ getAmount: formatAmount(outAfterCosts) });
    };

    const recalcFromGet = (nextGetAmount: string, nextSendCur = draft.sendCurrency, nextGetCur = draft.getCurrency) => {
        const desiredOutAfterCosts = safeNum(nextGetAmount);
        const ps = priceUSDT(nextSendCur.symbol);
        const pg = priceUSDT(nextGetCur.symbol);

        if (!ps || !pg || desiredOutAfterCosts <= 0) {
            onDraftChange({ sendAmount: "" });
            return;
        }

        const idealOut = desiredOutAfterCosts / bpsToFactor(TOTAL_BPS);
        const requiredSend = (idealOut * pg) / ps;

        onDraftChange({ sendAmount: formatAmount(requiredSend) });
    };

    // Live rate (no costs)
    const liveRate = useMemo(() => {
        const ps = priceUSDT(draft.sendCurrency.symbol);
        const pg = priceUSDT(draft.getCurrency.symbol);
        if (!ps || !pg) return "";
        return formatAmount(ps / pg);
    }, [draft.sendCurrency.symbol, draft.getCurrency.symbol]);

    const approxUsd = useMemo(() => {
        const ps = priceUSDT(draft.sendCurrency.symbol);
        if (!ps) return "";
        return ps.toFixed(2);
    }, [draft.sendCurrency.symbol]);

    const sendUsd = useMemo(() => {
        const ps = priceUSDT(draft.sendCurrency.symbol);
        const a = safeNum(draft.sendAmount);
        return ps && a > 0 ? ps * a : 0;
    }, [draft.sendAmount, draft.sendCurrency.symbol]);

    const getUsd = useMemo(() => {
        const pg = priceUSDT(draft.getCurrency.symbol);
        const b = safeNum(draft.getAmount);
        return pg && b > 0 ? pg * b : 0;
    }, [draft.getAmount, draft.getCurrency.symbol]);

    const estimatedFeeUsd = useMemo(() => {
        const ps = priceUSDT(draft.sendCurrency.symbol);
        const pg = priceUSDT(draft.getCurrency.symbol);
        const a = safeNum(draft.sendAmount);
        if (!ps || !pg || a <= 0) return 0;

        const idealOut = (a * ps) / pg;
        const outAfterCosts = idealOut * bpsToFactor(TOTAL_BPS);
        const feeOutToken = Math.max(idealOut - outAfterCosts, 0);

        return feeOutToken * pg;
    }, [draft.sendAmount, draft.sendCurrency.symbol, draft.getCurrency.symbol]);

    // --- Currency selector state (kept inside widget, persisted via draft updates) ---
    const [selectorOpen, setSelectorOpen] = useMemo(() => {
        // tiny trick: avoid another useState file explosion; keep modal in draft? no.
        // We'll use window-scoped state by returning functions that read/write a global,
        // but for simplicity in a single-file answer: use a local static closure.
        // ✅ Practical approach: just use a normal useState.
        return [] as any;
    }, []);
    // ^ We can't use that trick in TS safely in one snippet.
    // We'll implement selector state below as normal useState.
    // (kept here to indicate selector isn't persisted - only selected currency is.)

    // Normal local state:
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);
    const [selectorSide, setSelectorSide] = useState<"send" | "get">("send");


    const openSelector = (side: "send" | "get") => {
        setSelectorSide(side);
        setIsSelectorOpen(true);
    };

    const selectedId = selectorSide === "send" ? draft.sendCurrency.id : draft.getCurrency.id;

    const onSelectCurrency = (c: Currency) => {
        if (selectorSide === "send") {
            onDraftChange({ sendCurrency: c });
            recalcFromSend(draft.sendAmount, c, draft.getCurrency);
        } else {
            onDraftChange({ getCurrency: c });
            recalcFromSend(draft.sendAmount, draft.sendCurrency, c);
        }
        setIsSelectorOpen(false);
    };

    const handleSwapSides = () => {
        const nextSendCurrency = draft.getCurrency;
        const nextGetCurrency = draft.sendCurrency;

        const nextSendAmount = draft.getAmount;
        const nextGetAmount = draft.sendAmount;

        onDraftChange({
            sendCurrency: nextSendCurrency,
            getCurrency: nextGetCurrency,
            sendAmount: nextSendAmount,
            getAmount: nextGetAmount,
        });

        // ensure consistent after swap (derive output from send)
        recalcFromSend(nextSendAmount, nextSendCurrency, nextGetCurrency);
    };

    const stepper = (
        <div className="mt-3 flex gap-3">
            <div className={`h-1.5 flex-1 rounded-full ${draft.step >= 1 ? "bg-indigo-600/70" : "bg-black/10"}`} />
            <div className={`h-1.5 flex-1 rounded-full ${draft.step >= 2 ? "bg-indigo-600/70" : "bg-black/10"}`} />
            <div className={`h-1.5 flex-1 rounded-full ${draft.step >= 3 ? "bg-indigo-600/70" : "bg-black/10"}`} />
            <div className={`h-1.5 flex-1 rounded-full ${draft.step >= 4 ? "bg-indigo-600/70" : "bg-black/10"}`} />
        </div>
    );

    const goNext = () => {
        if (draft.step === 1) {
            // First time progression: generate swapId and open /swap/[id]?step=2
            if (!swapId) onCreateSwap();
            else onNavigateStep(2);
            return;
        }
        if (draft.step === 2) {
            onNavigateStep(3);
            return;
        }
        if (draft.step === 3) {
            onNavigateStep(4);
            return;
        }
    };

    const goBack = () => {
        if (!swapId) return;
        if (draft.step === 2) onNavigateStep(1);
        else if (draft.step === 3) onNavigateStep(2);
        else if (draft.step === 4) onNavigateStep(3);
    };

    return (
        <div className="w-full max-w-[420px]">
            <div className="rounded-3xl bg-white/80 shadow-xl shadow-black/10 ring-1 ring-black/5 backdrop-blur">
                {/* Tabs (kept visually same) */}
                <div className="grid grid-cols-3 gap-2 p-3">
                    <TabButton active>Exchange</TabButton>
                    <TabButton active={false}>Buy</TabButton>
                    <TabButton active={false}>Sell</TabButton>
                </div>

                <div className="px-5 pb-6">
                    {/* Header with back icon for steps > 1 */}
                    <div className="flex items-center justify-between pt-3">
                        <div className="flex items-center gap-3">
                            {draft.step > 1 ? (
                                <button
                                    type="button"
                                    onClick={goBack}
                                    className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5"
                                    aria-label="Back"
                                >
                                    ←
                                </button>
                            ) : null}

                            <div className="flex items-baseline gap-2">
                                <span className="text-lg font-semibold text-indigo-600">{draft.step}/4</span>
                                <h2 className="text-xl font-semibold text-black/90">{stepLabel}</h2>
                            </div>
                        </div>

                        <button
                            className="grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white text-black/60 hover:bg-black/5"
                            aria-label="Help"
                        >
                            ?
                        </button>
                    </div>

                    {stepper}

                    {/* STEP 1 */}
                    {draft.step === 1 ? (
                        <>
                            <div className="mt-5 rounded-2xl border border-black/10 bg-white p-4">
                                <div className="space-y-3">
                                    <TokenRow
                                        label="You send"
                                        currency={draft.sendCurrency}
                                        value={draft.sendAmount}
                                        subValue={sendUsd > 0 ? `≈ $${formatUSD(sendUsd)}` : ""}
                                        onChange={(v) => {
                                            onDraftChange({ sendAmount: v });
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
                                        currency={draft.getCurrency}
                                        value={draft.getAmount}
                                        subValue={getUsd > 0 ? `≈ $${formatUSD(getUsd)}` : ""}
                                        onChange={(v) => {
                                            onDraftChange({ getAmount: v });
                                            recalcFromGet(v);
                                        }}
                                        onPickCurrency={() => openSelector("get")}
                                    />
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-black/50">
                                1 {draft.sendCurrency.symbol} ={" "}
                                <span className="font-medium text-black/70">
                                    {liveRate} {draft.getCurrency.symbol}
                                </span>{" "}
                                {approxUsd ? `(~$${approxUsd} USD)` : null}
                            </p>

                            <p className="mt-2 text-xs text-black/45">
                                Total estimated fee (incl. slippage):{" "}
                                <span className="font-medium text-black/70">${formatUSD(estimatedFeeUsd)}</span>{" "}
                                <span className="text-black/35">
                                    ({(MOCK_FEE_BPS / 100).toFixed(2)}% fee + {(MOCK_SLIPPAGE_BPS / 100).toFixed(2)}% slippage)
                                </span>
                            </p>
                        </>
                    ) : null}

                    {/* STEP 2 */}
                    {draft.step === 2 ? (
                        <>
                            {/* summary row (like screenshot) */}
                            {/* STEP 2 – compact summary (single line) */}
                            <div className="mt-5 rounded-2xl border border-black/10 bg-white p-4">
                                <div className="flex items-start justify-between gap-4">
                                    {/* SEND */}
                                    <div>
                                        <div className="text-sm text-black/55">
                                            You send {draft.sendCurrency.symbol}
                                        </div>
                                        <div className="mt-1 text-2xl font-semibold text-black/90">
                                            {draft.sendAmount || "0"}
                                        </div>
                                        <div className="mt-1 flex items-center gap-2 text-sm text-black/55">
                                            {draft.sendCurrency.name}
                                            <span className="rounded-md bg-black/10 px-2 py-0.5 text-xs font-semibold text-black/70">
                                                {draft.sendCurrency.symbol}
                                            </span>
                                        </div>
                                    </div>

                                    {/* ARROW */}
                                    <div className="pt-6 text-2xl text-black/40">→</div>

                                    {/* GET */}
                                    <div>
                                        <div className="text-sm text-black/55">
                                            You get {draft.getCurrency.symbol}
                                        </div>
                                        <div className="mt-1 text-2xl font-semibold text-black/90">
                                            ~ {draft.getAmount || "0"}
                                        </div>
                                        <div className="mt-1 flex items-center gap-2 text-sm text-black/55">
                                            {draft.getCurrency.name}
                                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                                {draft.getCurrency.symbol}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>


                            {/* warning */}
                            <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-4 text-amber-900 ring-1 ring-amber-100">
                                <div className="flex gap-3">
                                    <div className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-amber-200 text-amber-900">
                                        !
                                    </div>
                                    <p className="text-sm leading-relaxed">
                                        Remember to set a sufficient network fee in your wallet to ensure your{" "}
                                        {draft.sendCurrency.symbol} transfer is confirmed quickly—using RBF delays its processing.
                                    </p>
                                </div>
                            </div>

                            {/* transaction details + address input */}
                            <div className="mt-4">
                                <div className="flex items-center justify-between px-1">
                                    <div className="text-base font-semibold text-black/85">Transaction details</div>
                                    <div className="text-xl text-black/40">▾</div>
                                </div>

                                <div className="mt-3 rounded-2xl border border-emerald-600/40 bg-white p-4 ring-1 ring-emerald-600/20">
                                    <div className="mb-2 inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                        {draft.getCurrency.symbol}
                                    </div>

                                    <label className="block text-sm text-black/55">
                                        Destination address ({draft.getCurrency.symbol})
                                    </label>

                                    <div className="mt-2 flex items-center gap-3">
                                        <input
                                            value={draft.address}
                                            onChange={(e) => onDraftChange({ address: e.target.value })}
                                            placeholder="0x… / address"
                                            className="w-full bg-transparent text-base text-black/85 outline-none placeholder:text-black/30"
                                        />
                                        <button
                                            type="button"
                                            className="grid h-10 w-10 place-items-center rounded-xl hover:bg-black/5"
                                            aria-label="Paste / scan"
                                            title="Paste / scan"
                                        >
                                            ⧉
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* terms */}
                            <p className="mt-4 text-sm text-black/55">
                                By clicking the button below, I agree to the{" "}
                                <span className="text-indigo-600 underline">Terms of Use</span>,{" "}
                                <span className="text-indigo-600 underline">Privacy Policy</span> and{" "}
                                <span className="text-indigo-600 underline">AML/KYC</span>
                            </p>

                            {/* fee (bottom) */}
                            <p className="mt-3 text-xs text-black/45">
                                Total estimated fee (incl. slippage):{" "}
                                <span className="font-medium text-black/70">${formatUSD(estimatedFeeUsd)}</span>{" "}
                                <span className="text-black/35">
                                    ({(MOCK_FEE_BPS / 100).toFixed(2)}% fee + {(MOCK_SLIPPAGE_BPS / 100).toFixed(2)}% slippage)
                                </span>
                            </p>
                        </>
                    ) : null}

                    {/* CTA */}
                    <button
                        onClick={goNext}
                        className="mt-5 w-full rounded-full bg-emerald-300 px-5 py-3.5 text-sm font-semibold text-black/80 shadow-sm hover:brightness-95 active:brightness-90 disabled:opacity-50"
                        disabled={draft.step === 2 && draft.address.trim().length < 6}
                    >
                        Next step
                    </button>
                </div>
            </div>

            <CurrencySelector
                open={isSelectorOpen}
                selectedId={selectedId}
                currencies={MOCK_CURRENCIES}
                onClose={() => setIsSelectorOpen(false)}
                onSelect={onSelectCurrency}
            />
        </div>
    );
}

function TabButton({ active, children }: { active?: boolean; children: React.ReactNode }) {
    return (
        <button
            className={[
                "rounded-2xl px-3 py-3 text-sm font-medium transition",
                active ? "bg-white text-black/90 shadow-sm ring-1 ring-black/5" : "bg-black/5 text-black/60",
            ].join(" ")}
            type="button"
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
