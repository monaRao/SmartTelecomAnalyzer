let sessionDownloadedBytes = 0;
let speedTestRunsCount = 0;
let logsSavedCount = 0;

export function recordDownloadedBytes(bytes = 0) {
  const safeBytes = Number(bytes) || 0;
  if (safeBytes > 0) {
    sessionDownloadedBytes += safeBytes;
    speedTestRunsCount += 1;
  }
}

export function recordSavedLogUsage() {
  logsSavedCount += 1;
}

export function formatBytes(bytes = 0) {
  const b = Number(bytes) || 0;
  if (b <= 0) return '0.00 MB';
  const mb = b / (1024 * 1024);
  if (mb < 1) {
    return `${(b / 1024).toFixed(1)} KB`;
  }
  return `${mb.toFixed(2)} MB`;
}

export function getDataUsageSummary() {
  const estimatedSyncBytes = logsSavedCount * 2048; // ~2 KB per Firestore log payload
  const totalBytes = sessionDownloadedBytes + estimatedSyncBytes;

  return {
    sessionDownloadedBytes,
    estimatedSyncBytes,
    totalBytes,
    formattedTotal: formatBytes(totalBytes),
    formattedTestData: formatBytes(sessionDownloadedBytes),
    speedTestRunsCount,
    logsSavedCount
  };
}