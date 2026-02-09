import { Currency } from "./types";

export const MOCK_CURRENCIES: Currency[] = [
  { id: "btc", symbol: "BTC", name: "Bitcoin", tag: "BTC", iconText: "₿", category: "all" },
  { id: "eth", symbol: "ETH", name: "Ethereum", tag: "ETH", iconText: "Ξ", category: "all" },
  { id: "usdt-trx", symbol: "USDT", name: "Tether", chain: "Tron Chain", tag: "TRX", iconText: "₮", category: "stables" },
  { id: "xmr", symbol: "XMR", name: "Monero", tag: "XMR", iconText: "M", category: "gainers" },
  { id: "ltc", symbol: "LTC", name: "Litecoin", tag: "LTC", iconText: "Ł", category: "all" },
  { id: "usdc-sol", symbol: "USDC", name: "USD Coin", chain: "Solana Chain", tag: "SOL", iconText: "$", category: "stables" },
];
