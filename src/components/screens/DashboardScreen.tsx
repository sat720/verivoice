import { useMemo, useState } from 'react';
import { Download, MapPin, Mic, Search, Sparkles } from 'lucide-react';
import type { Application, Executive, RoleSession } from '../../types/cpv';
import { exportApplicationsCsv } from '../../services/csvExporter';
import { StatusBadge } from '../common/StatusBadge';
import { CaseDetailDrawer } from '../common/CaseDetailDrawer';

interface DashboardScreenProps {
  session: RoleSession;
  applications: Application[];
  executives: Executive[];
  loading: boolean;
  assigning: boolean;
  onAutoAssign: () => void;
  onOpenVoiceVerification: (app: Application) => void;
  onApplicationUpdated: (updated: Application) => void;
}

const BANKS = ['All', 'HDFC Bank', 'SBI', 'ICICI Bank', 'Axis Bank'];
const STATUSES = ['All', 'Pending', 'Positive', 'Negative', 'Refer to Credit'];

export function DashboardScreen({
  session,
  applications,
  executives,
  loading,
  assigning,
  onAutoAssign,
  onOpenVoiceVerification,
  onApplicationUpdated,
}: DashboardScreenProps) {
  const isManager = session.role === 'manager';

  const [searchQuery, setSearchQuery] = useState('');
  const [bankFilter, setBankFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [execFilter, setExecFilter] = useState('All');
  const [selectedDrawerCase, setSelectedDrawerCase] = useState<Application | null>(null);

  const areaOptions = useMemo(() => {
    const unique = Array.from(new Set(applications.map((a) => a.area))).sort();
    return ['All', ...unique];
  }, [applications]);

  const roleScopedApplications = useMemo(() => {
    if (isManager) return applications;
    return applications.filter(
      (app) => app.assignedExecutiveId === session.executive.id
    );
  }, [applications, isManager, session]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleScopedApplications.filter((app) => {
      if (bankFilter !== 'All' && app.bankName !== bankFilter) return false;
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (isManager && areaFilter !== 'All' && app.area !== areaFilter) return false;
      if (isManager && execFilter !== 'All') {
        if (execFilter === 'Unassigned') {
          if (app.assignedExecutiveName !== 'Unassigned') return false;
        } else if (app.assignedExecutiveId !== execFilter) {
          return false;
        }
      }
      if (q) {
        const hay = `${app.id} ${app.customerName} ${app.address} ${app.area} ${app.bankName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roleScopedApplications, searchQuery, bankFilter, statusFilter, isManager, areaFilter, execFilter]);

  const stats = useMemo(() => {
    const total = roleScopedApplications.length;
    const pending = roleScopedApplications.filter((a) => a.status === 'Pending').length;
    const verified = total - pending;
    const unassigned = roleScopedApplications.filter(
      (a) => !a.assignedExecutiveId || a.assignedExecutiveName === 'Unassigned'
    ).length;
    return { total, pending, verified, unassigned };
  }, [roleScopedApplications]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {isManager ? 'Verification Queue' : `${session.executive.name} — Assigned Cases`}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isManager
              ? 'Monitor incoming bank loan verifications, assign by locality, and export verified findings'
              : `Operating zones: ${session.executive.areas.join(', ')}`}
          </p>
        </div>

        {isManager ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAutoAssign}
              disabled={assigning || stats.unassigned === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-[var(--accent-ink)]" strokeWidth={1.5} aria-hidden="true" />
              <span>
                {assigning
                  ? 'Assigning…'
                  : stats.unassigned > 0
                  ? `Auto-Assign by Area (${stats.unassigned})`
                  : 'All Cases Assigned'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => exportApplicationsCsv(filteredApplications)}
              disabled={filteredApplications.length === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-solid)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Export Daily Report (CSV)</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Stat Cards (numbers only, shared height) */}
      <section aria-label="Case summary metrics" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-sm text-[var(--text-secondary)]">Total Applications</p>
          <p className="mt-2 text-3xl font-medium text-[var(--text-primary)] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-sm text-[var(--text-secondary)]">Pending</p>
          <p className="mt-2 text-3xl font-medium text-[var(--status-warn-text)] tabular-nums">
            {stats.pending}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-sm text-[var(--text-secondary)]">Verified</p>
          <p className="mt-2 text-3xl font-medium text-[var(--status-positive-text)] tabular-nums">
            {stats.verified}
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Filter applications"
        className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className={`min-w-0 ${isManager ? 'lg:col-span-1' : 'lg:col-span-2'}`}>
            <label htmlFor="case-search" className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                id="case-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Case ID, customer, address"
                className="min-h-[42px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] py-2 pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:text-sm"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label htmlFor="bank-filter" className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Bank
            </label>
            <select
              id="bank-filter"
              value={bankFilter}
              onChange={(e) => setBankFilter(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-base text-[var(--text-primary)] sm:text-sm"
            >
              {BANKS.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="status-filter" className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-base text-[var(--text-primary)] sm:text-sm"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {isManager ? (
            <>
              <div className="min-w-0">
                <label htmlFor="area-filter" className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Area
                </label>
                <select
                  id="area-filter"
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-base text-[var(--text-primary)] sm:text-sm"
                >
                  {areaOptions.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label htmlFor="exec-filter" className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Assigned Executive
                </label>
                <select
                  id="exec-filter"
                  value={execFilter}
                  onChange={(e) => setExecFilter(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-base text-[var(--text-primary)] sm:text-sm"
                >
                  <option value="All">All</option>
                  <option value="Unassigned">Unassigned</option>
                  {executives.map((exec) => (
                    <option key={exec.id} value={exec.id}>
                      {exec.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* Applications List / Table */}
      <section aria-label="Applications list" className="mt-6">
        {loading ? (
          <div className="space-y-3">
            <div className="h-20 rounded-xl bg-[var(--bg-raised)]" />
            <div className="h-20 rounded-xl bg-[var(--bg-raised)]" />
            <div className="h-20 rounded-xl bg-[var(--bg-raised)]" />
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No matching verification cases
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Adjust your search or filter selections to view applications.
            </p>
          </div>
        ) : isManager ? (
          <>
            {/* Desktop Manager Table */}
            <div className="hidden overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-xs font-medium text-[var(--text-muted)]">
                      <th className="px-4 py-3">Case ID</th>
                      <th className="px-4 py-3">Bank &amp; Type</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Locality</th>
                      <th className="px-4 py-3">Executive</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {filteredApplications.map((app) => (
                      <tr
                        key={app.id}
                        className="transition-colors hover:bg-[var(--bg-page)]"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-[var(--text-primary)] tabular-nums">
                          {app.id}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-[var(--text-primary)]">{app.bankName}</div>
                          <div className="text-xs text-[var(--text-muted)]">{app.verificationType}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-[var(--text-primary)]">{app.customerName}</div>
                          <div className="text-xs text-[var(--text-muted)] tabular-nums">{app.phone}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-[var(--text-primary)]">{app.area}</div>
                          <div className="text-xs text-[var(--text-muted)] tabular-nums">{app.pincode}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={
                              app.assignedExecutiveName === 'Unassigned'
                                ? 'font-medium text-[var(--status-warn-text)]'
                                : 'text-[var(--text-secondary)]'
                            }
                          >
                            {app.assignedExecutiveName}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedDrawerCase(app)}
                            className="inline-flex min-h-[36px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)]"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Manager Card List */}
            <div className="space-y-3 md:hidden">
              {filteredApplications.map((app) => (
                <article
                  key={app.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                      {app.id}
                    </span>
                    <StatusBadge status={app.status} />
                  </div>
                  <h2 className="mt-2 text-base font-medium text-[var(--text-primary)]">
                    {app.customerName}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {app.bankName} · {app.verificationType} · {app.area} ({app.pincode})
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                    <span className="text-xs text-[var(--text-secondary)]">
                      Executive:{' '}
                      <span className="font-medium text-[var(--text-primary)]">
                        {app.assignedExecutiveName}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedDrawerCase(app)}
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                    >
                      Inspect
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          /* Field Executive Card View */
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredApplications.map((app) => (
              <article
                key={app.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                        {app.id}
                      </span>
                      <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                        {app.bankName}
                      </span>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>

                  <h2 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                    {app.customerName}
                  </h2>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {app.verificationType} Verification
                  </p>

                  <div className="mt-3 flex items-start gap-2 text-sm text-[var(--text-secondary)]">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 leading-[1.45]">
                      {app.address} ({app.area})
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    Received {app.dateReceived}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenVoiceVerification(app)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                      app.status === 'Pending'
                        ? 'bg-[var(--accent-solid)] text-white hover:bg-[var(--accent-hover)]'
                        : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
                    }`}
                  >
                    <Mic className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>{app.status === 'Pending' ? 'Verify / Open' : 'Review / Re-verify'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <CaseDetailDrawer
        application={selectedDrawerCase}
        executives={executives}
        onClose={() => setSelectedDrawerCase(null)}
        onUpdated={onApplicationUpdated}
      />
    </main>
  );
}
