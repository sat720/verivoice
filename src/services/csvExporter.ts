import type { Application } from '../types/cpv';

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports currently filtered CPV applications as an Excel-ready UTF-8 CSV file.
 */
export function exportApplicationsCsv(applications: Application[]): void {
  const headers = [
    'Case ID',
    'Bank',
    'Type',
    'Customer',
    'Area',
    'Executive',
    'Status',
    'Formal Findings',
    'Updated Time',
  ];

  const rows = applications.map((app) => [
    app.id,
    app.bankName,
    app.verificationType,
    app.customerName,
    `${app.area} (${app.pincode})`,
    app.assignedExecutiveName,
    app.status,
    app.findings || 'Pending field visit',
    app.updatedAt,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `verivoice-cpv-report-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
