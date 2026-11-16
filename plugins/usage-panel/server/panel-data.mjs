const clamp = (value) => Math.max(0, Math.min(100, value));

// The account decides which windows exist. Never label every primary window as
// five hours: free and promotional plans can return a monthly window instead.
function windowLabel(minutes, fallback) {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) return fallback;
  if (minutes === 300) return 'Janela de 5 horas';
  if (minutes === 10080) return 'Janela semanal';
  if (minutes === 43200) return 'Janela de 30 dias';
  if (minutes % 1440 === 0) return `Janela de ${minutes / 1440} dias`;
  if (minutes % 60 === 0) return `Janela de ${minutes / 60} horas`;
  return `Janela de ${minutes} minutos`;
}

export function toPanelData(result) {
  const byId = result?.rateLimitsByLimitId;
  const account = byId?.codex ?? result?.rateLimits;
  if (!account) throw new Error('A conta não retornou os limites do Codex.');
  const makeWindow = (id, label, window) => {
    const used = window?.usedPercent;
    const usedPercent = typeof used === 'number' && Number.isFinite(used) ? clamp(used) : null;
    const reset = window?.resetsAt;
    const validReset = typeof reset === 'number' && Number.isFinite(reset) && reset > 0 && reset < 8640000000000;
    return {
      id, label,
      usedPercent,
      remainingPercent: usedPercent === null ? null : 100 - usedPercent,
      resetsAt: validReset ? new Date(reset * 1000).toISOString() : null,
      windowDurationMins: typeof window?.windowDurationMins === 'number' && window.windowDurationMins > 0 ? window.windowDurationMins : null,
    };
  };
  const windows = [];
  if (account.primary) windows.push(makeWindow('primary', windowLabel(account.primary.windowDurationMins, 'Janela principal'), account.primary));
  if (account.secondary) windows.push(makeWindow('secondary', windowLabel(account.secondary.windowDurationMins, 'Janela secundária'), account.secondary));
  if (windows.length === 0) windows.push(makeWindow('primary', 'Janela principal', account.primary));
  const plan = typeof account.planType === 'string' && account.planType ? account.planType : null;
  return {
    source: 'codex-app-server',
    plan: plan ? plan.charAt(0).toUpperCase() + plan.slice(1) : 'ChatGPT',
    windows,
    timeZone: 'America/Sao_Paulo',
    updatedAt: new Date().toISOString(),
  };
}
