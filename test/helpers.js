// Hourly EnergyZero-shaped response: `count` hours from `start` (ms), the
// market price of hour i being `priceOf(i)`.
export function energyZeroBody(start, count, priceOf) {
  return {
    Prices: Array.from({ length: count }, (_, i) => ({
      readingDate: new Date(start + i * 3_600_000).toISOString(),
      price: priceOf(i),
    })),
  };
}

export const fakeFetch =
  (body, ok = true, status = 200) =>
  async () => ({
    ok,
    status,
    json: async () => body,
  });
