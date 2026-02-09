"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import SwapWidget, { type SwapDraft, type SwapStep } from "./SwapWidget";
import { MOCK_CURRENCIES } from "./mockCurrencies";

const STORAGE_PREFIX = "swap_draft:";

function getStorageKey(id: string) {
  return `${STORAGE_PREFIX}${id}`;
}

function readDraft(id: string): SwapDraft | null {
  try {
    const raw = localStorage.getItem(getStorageKey(id));
    if (!raw) return null;
    return JSON.parse(raw) as SwapDraft;
  } catch {
    return null;
  }
}

function writeDraft(id: string, draft: SwapDraft) {
  try {
    localStorage.setItem(getStorageKey(id), JSON.stringify(draft));
  } catch {
    // ignore
  }
}

function parseStep(v: string | null): SwapStep | null {
  if (!v) return null;
  const n = Number(v);
  if (n === 1 || n === 2 || n === 3 || n === 4) return n;
  return null;
}

export default function SwapWidgetRoute() {
  const router = useRouter();
  const params = useParams<{ swapId?: string }>();
  const searchParams = useSearchParams();

  const swapId = params?.swapId;
  const urlStep = useMemo(() => parseStep(searchParams.get("step")), [searchParams]);

  const [draft, setDraft] = useState<SwapDraft>(() => ({
    step: 1,
    sendAmount: "0.1",
    getAmount: "",
    sendCurrency: MOCK_CURRENCIES[0], // BTC
    getCurrency: MOCK_CURRENCIES[1],  // ETH
    address: "",
    rateMode: "floating",
  }));

  // On mount (or swapId change): load draft if swapId exists
  useEffect(() => {
    if (!swapId) return;

    const stored = readDraft(swapId);
    if (stored) setDraft(stored);
  }, [swapId]);

  // Sync step: URL step overrides stored draft step
  useEffect(() => {
    if (!swapId) return;
    if (!urlStep) return;

    setDraft((d) => ({ ...d, step: urlStep }));
  }, [swapId, urlStep]);

  // Persist whenever draft changes (only when swapId exists)
  useEffect(() => {
    if (!swapId) return;
    writeDraft(swapId, draft);
  }, [swapId, draft]);

  const createSwapAndGoStep2 = () => {
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const next: SwapDraft = { ...draft, step: 2 };
    writeDraft(id, next);

    router.push(`/swap/${id}?step=2`);
  };

  const navigateStep = (nextStep: SwapStep) => {
    // No swapId yet? allow only step 1 on /swap
    if (!swapId) return;

    router.push(`/swap/${swapId}?step=${nextStep}`);
    // state updates via effect
  };

  const updateDraft = (patch: Partial<SwapDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
  };

  return (
    <SwapWidget
      swapId={swapId}
      draft={draft}
      onDraftChange={updateDraft}
      onCreateSwap={createSwapAndGoStep2}
      onNavigateStep={navigateStep}
    />
  );
}
