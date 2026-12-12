const PING_URL = 'https://clients3.google.com/generate_204';
const DOWNLOAD_TEST_URL = 'https://speed.cloudflare.com/__down?bytes=5000000'; // ~5 MB test payload

export async function measurePingMs(timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const start = Date.now();
  try {
    await fetch(`${PING_URL}?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal
    });
    const elapsed = Math.max(1, Date.now() - start);
    return elapsed;
  } finally {
    clearTimeout(timer);
  }
}

export async function measureDownloadSpeedMbps(timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const start = Date.now();
  try {
    const response = await fetch(`${DOWNLOAD_TEST_URL}&t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`Speed test HTTP ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const durationSec = Math.max(0.05, (Date.now() - start) / 1000);
    const bytes = arrayBuffer.byteLength || 0;
    const megabits = (bytes * 8) / (1024 * 1024);
    const mbps = Number((megabits / durationSec).toFixed(2));

    return {
      downloadMbps: mbps,
      bytesDownloaded: bytes,
      durationSec: Number(durationSec.toFixed(2))
    };
  } finally {
    clearTimeout(timer);
  }
}

export function rateConnectionSpeed(downloadMbps, pingMs) {
  if (downloadMbps >= 25 && pingMs <= 60) return 'Fast';
  if (downloadMbps >= 5 && pingMs <= 150) return 'Moderate';
  return 'Slow';
}