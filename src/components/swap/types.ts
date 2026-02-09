export type CurrencyCategory = "all" | "stables" | "gainers" | "losers" | "new";

export type Currency = {
  id: string;
  symbol: string;      // BTC
  name: string;        // Bitcoin
  chain?: string;      // Tron Chain, Solana Chain etc
  tag?: string;        // BTC / ETH / TRX / SOL etc (small colored badge)
  iconText?: string;   // simple fallback icon (B/E/etc)
  category?: CurrencyCategory;
};
