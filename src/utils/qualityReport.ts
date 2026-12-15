import {
  getDisplayShift,
  getRecordDate,
  getRecordTime,
  InstrumentTestRecord,
  SHIFT_TIMINGS,
} from '../data/calibrationData';

function esc(v: unknown): string {
  return String(v ?? '—')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildQualityReportHtml(row: InstrumentTestRecord): string {
  const shiftName = getDisplayShift(row);
  const shiftWindow = SHIFT_TIMINGS[shiftName] || '';
  const testedDate = getRecordDate(row);
  const testedTime = getRecordTime(row);
  const generatedAt = new Date().toLocaleString();

  const badgeBg =
    row.category === 'PASS'
      ? '#ecfdf5'
      : row.category === 'REWORK'
        ? '#fffbeb'
        : '#fff1f2';
  const badgeColor =
    row.category === 'PASS'
      ? '#047857'
      : row.category === 'REWORK'
        ? '#b45309'
        : '#be123c';
  const badgeBorder =
    row.category === 'PASS'
      ? '#a7f3d0'
      : row.category === 'REWORK'
        ? '#fcd34d'
        : '#fecdd3';

  const reasonsHtml = row.detailReasons.length
    ? `<ul style="margin:6px 0 0 18px;padding:0;">${row.detailReasons
        .map((r) => `<li style="margin-bottom:4px;color:#9f1239;font-weight:600;">${esc(r)}</li>`)
        .join('')}</ul>`
    : `<p style="margin:6px 0 0;color:#047857;font-weight:600;">No defects recorded — all Range Setting and Time Delay checks passed.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>WIKA Quality Test Report — ${esc(row.instrumentId)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 32px;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.06);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #004A99;
      padding-bottom: 18px;
      margin-bottom: 22px;
    }
    .wika-mark {
      display: inline-block;
      border: 4px solid #004A99;
      padding: 4px 12px;
      font-size: 24px;
      font-weight: 900;
      letter-spacing: 2px;
      color: #004A99;
      font-family: Arial, sans-serif;
    }
    .title-block h1 { margin: 0; font-size: 20px; color: #0f172a; }
    .title-block p { margin: 4px 0 0; font-size: 12px; color: #64748b; }
    .status-stamp {
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.06em;
      background: ${badgeBg};
      color: ${badgeColor};
      border: 1.5px solid ${badgeBorder};
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 22px;
    }
    .meta-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
    }
    .meta-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
    }
    .meta-val {
      margin-top: 4px;
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 22px;
      font-size: 13px;
    }
    th, td {
      border: 1px solid #e2e8f0;
      padding: 10px 12px;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #475569;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .reason-box {
      border: 1px solid ${badgeBorder};
      background: ${badgeBg};
      border-radius: 8px;
      padding: 14px 16px;
      margin-bottom: 24px;
      font-size: 13px;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #e2e8f0;
      padding-top: 14px;
      font-size: 11px;
      color: #64748b;
    }
    .print-btn {
      background: #004A99;
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { box-shadow: none; border: none; padding: 12px; }
      .print-btn { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div style="display:flex;align-items:center;gap:16px;">
        <div class="wika-mark">WIKA</div>
        <div class="title-block">
          <h1>Quality &amp; Flow-Switch Test Report</h1>
          <p>Unique Equipment Calibration &amp; Procedure Verification Certificate</p>
        </div>
      </div>
      <div class="status-stamp">${esc(row.category)}</div>
    </div>

    <div class="meta-grid">
      <div class="meta-box">
        <div class="meta-label">Instrument ID (Unique)</div>
        <div class="meta-val mono">${esc(row.instrumentId)}</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Master Gauge</div>
        <div class="meta-val">${esc(row.masterGauge)}</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Shift &amp; Window</div>
        <div class="meta-val">${esc(shiftName)}${shiftWindow ? ` (${esc(shiftWindow)})` : ''}</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Tested Date &amp; Time</div>
        <div class="meta-val mono">${esc(testedDate)} ${esc(testedTime)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Procedure Parameter</th>
          <th class="num">Measured Value</th>
          <th>Unit / Spec</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Range Setting Procedure Status</td>
          <td class="num">${esc(row.rangeSettingStatus)}</td>
          <td>Procedure Result</td>
        </tr>
        <tr>
          <td>Range Setting Procedure Date/Time</td>
          <td class="num mono">${esc(row.rangeSettingDateTime)}</td>
          <td>Timestamp</td>
        </tr>
        <tr>
          <td>Range Setting Procedure Flow Rate</td>
          <td class="num">${row.rangeSettingFlowRateLpm !== null ? row.rangeSettingFlowRateLpm.toFixed(2) : '—'}</td>
          <td>LPM (Spec: 15–38)</td>
        </tr>
        <tr>
          <td>Range Setting Procedure Pressure</td>
          <td class="num">${row.rangeSettingPressureBar !== null ? row.rangeSettingPressureBar.toFixed(2) : '—'}</td>
          <td>bar</td>
        </tr>
        <tr>
          <td>Time Delay Procedure (30s) Status</td>
          <td class="num">${esc(row.td30Status)}</td>
          <td>Spec: 15–45 secs</td>
        </tr>
        <tr>
          <td>Time Delay Procedure Elapsed Time (30s)</td>
          <td class="num">${row.timeDelayElapsedSec !== null ? row.timeDelayElapsedSec.toFixed(1) : '—'}</td>
          <td>sec (Spec: 15–45)</td>
        </tr>
        <tr>
          <td>Time Delay Procedure Flow Rate (30s)</td>
          <td class="num">${row.timeDelayFlowRate30sLpm !== null ? row.timeDelayFlowRate30sLpm.toFixed(2) : '—'}</td>
          <td>LPM</td>
        </tr>
        <tr>
          <td>Time Delay Procedure Pressure (30s)</td>
          <td class="num">${row.td30PressureBar !== null ? row.td30PressureBar.toFixed(2) : '—'}</td>
          <td>bar</td>
        </tr>
        <tr>
          <td>Time Delay Procedure (70s) Status</td>
          <td class="num">${esc(row.td70Status)}</td>
          <td>Spec: 35–90 secs</td>
        </tr>
        <tr>
          <td>Time Delay Procedure Elapsed Time (70s)</td>
          <td class="num">${row.td70ElapsedSec !== null ? row.td70ElapsedSec.toFixed(1) : '—'}</td>
          <td>sec (Spec: 35–90)</td>
        </tr>
        <tr>
          <td>Time Delay Procedure Flow Rate (70s)</td>
          <td class="num">${row.td70FlowRateLpm !== null ? row.td70FlowRateLpm.toFixed(2) : '—'}</td>
          <td>LPM</td>
        </tr>
        <tr>
          <td>Time Delay Procedure Pressure (70s)</td>
          <td class="num">${row.td70PressureBar !== null ? row.td70PressureBar.toFixed(2) : '—'}</td>
          <td>bar</td>
        </tr>
        <tr>
          <td>Repeatability Check Procedure Flow Rate</td>
          <td class="num">${row.repeatFlowRateLpm !== null ? row.repeatFlowRateLpm.toFixed(2) : '—'}</td>
          <td>LPM (Spec: 15–38)</td>
        </tr>
        <tr>
          <td>Repeatability Check Procedure Pressure</td>
          <td class="num">${row.repeatPressureBar !== null ? row.repeatPressureBar.toFixed(2) : '—'}</td>
          <td>bar (Separate)</td>
        </tr>
        <tr>
          <td>Repeatability Check Procedure Elapsed Time</td>
          <td class="num">${row.repeatElapsedSec !== null ? row.repeatElapsedSec.toFixed(1) : '—'}</td>
          <td>sec</td>
        </tr>
      </tbody>
    </table>

    <div class="reason-box">
      <div class="meta-label" style="color:${badgeColor};">Disposition &amp; Root Cause Notes (${esc(row.failedStage)})</div>
      ${reasonsHtml}
    </div>

    <div class="footer">
      <span>Generated: ${esc(generatedAt)} &bull; WIKA Quality Dashboard (0 Duplicate IDs)</span>
      <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
</body>
</html>`;
}

export function downloadInstrumentQualityReport(row: InstrumentTestRecord): void {
  const html = buildQualityReportHtml(row);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeId = row.instrumentId.replace(/[^A-Za-z0-9_-]/g, '_');
  const a = document.createElement('a');
  a.href = url;
  a.download = `WIKA_Quality_Test_Report_${safeId}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
