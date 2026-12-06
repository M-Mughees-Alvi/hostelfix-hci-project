import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ChevronLeft, Download, Filter } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchComplaints,
  fetchHostelStructure,
  formatFriendlyError
} from '../../services/api';

const CATEGORIES = ['All', 'Water', 'Electricity', 'Furniture', 'Cleaning', 'AC / Fan', 'Internet', 'Other / Not listed'];
const STATUSES = ['All', 'Reported', 'Assigned', 'Technician on the way', 'Under repair', 'Fixed'];

export function ComplaintQueue() {
  const { t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [chip, setChip] = useState(() => {
    const p = searchParams.get('status');
    if (p === 'Reported') return 'unassigned';
    if (p === 'Assigned') return 'assigned';
    return 'all';
  });
  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, struct] = await Promise.all([fetchComplaints(), fetchHostelStructure()]);
      setItems(data);
      setBuildings(struct.buildings);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (chip === 'unassigned' && item.status !== 'Reported') return false;
      if (
        chip === 'assigned' &&
        !['Assigned', 'Technician on the way', 'Under repair'].includes(item.status)
      ) {
        return false;
      }
      if (chip === 'fixed' && item.status !== 'Fixed') return false;

      if (buildingFilter !== 'All' && item.building_id !== buildingFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          item.ticket_code?.toLowerCase().includes(q) ||
          item.location_label?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [items, chip, buildingFilter, categoryFilter, statusFilter, search]);

  const handleExportCsv = () => {
    const headers = ['Ticket', 'Location', 'Category', 'Priority', 'Status', 'Created At'];
    const rows = filtered.map((c) => [
      c.ticket_code,
      `"${(c.location_label || '').replace(/"/g, '""')}"`,
      c.category,
      c.priority,
      c.status,
      new Date(c.created_at).toISOString()
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hostelfix-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    addToast(t('Exported {count} complaint record(s) to CSV.', { count: filtered.length }));
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header row-between">
          <div>
            <button type="button" className="back-link" onClick={() => navigate('/warden')}>
              <ChevronLeft size={15} className="hf-rtl-flip" />
              <span>{t('Dashboard')}</span>
            </button>
            <p className="eyebrow">{t('wardenWorkspace')}</p>
            <h1 className="page-title">{t('Complaint Queue')}</h1>
          </div>
          <button
            type="button"
            className="hf-btn hf-btn-secondary hf-btn-sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download size={15} />
            <span>{t('Export CSV')}</span>
          </button>
        </div>

        <div className="hf-filter-row">
          {[
            { id: 'all', label: t('All') },
            { id: 'unassigned', label: t('Unassigned') },
            { id: 'assigned', label: t('Assigned') },
            { id: 'fixed', label: t('Fixed') }
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              className={`hf-chip ${chip === c.id ? 'active' : ''}`}
              onClick={() => setChip(c.id)}
            >
              <Filter size={13} />
              <span>{c.label}</span>
              {chip === c.id && <Check size={13} />}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
            gap: '0.85rem',
            marginBottom: '1.25rem'
          }}
        >
          <div className="hf-field">
            <label className="hf-label" htmlFor="cq-search">
              {t('Search')}
            </label>
            <input
              id="cq-search"
              type="text"
              className="hf-input"
              placeholder={t('Ticket / location')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="hf-field">
            <label className="hf-label" htmlFor="cq-building">
              {t('Building')}
            </label>
            <select
              id="cq-building"
              className="hf-select"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
            >
              <option value="All">{t('All')}</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hf-field">
            <label className="hf-label" htmlFor="cq-cat">
              {t('Category')}
            </label>
            <select
              id="cq-cat"
              className="hf-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? t('All') : tv(c)}
                </option>
              ))}
            </select>
          </div>

          <div className="hf-field">
            <label className="hf-label" htmlFor="cq-status">
              {t('Status')}
            </label>
            <select
              id="cq-status"
              className="hf-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? t('All') : tv(s)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No complaints match your filters"
            description="Adjust the status chip or search term to view other hostel tickets."
          />
        ) : (
          <section className="hf-table-card">
            <div className="hf-table-card-head">
              <div className="hf-table-card-head-left">
                <div className="hf-header-counts" aria-label={t('Review and filter complaints')}>
                  <span className="hf-orange-pill">{t('Showing: {count}', { count: filtered.length })}</span>
                  <span className="hf-orange-pill">
                    {t('Unassigned: {count}', {
                      count: filtered.filter((c) => c.status === 'Reported').length
                    })}
                  </span>
                  <span className="hf-orange-pill">
                    {t('In Progress: {count}', {
                      count: filtered.filter((c) =>
                        ['Assigned', 'Technician on the way', 'Under repair'].includes(c.status)
                      ).length
                    })}
                  </span>
                </div>
                <h2>{t('Review and filter complaints')}</h2>
              </div>
            </div>
            <div className="hf-table-scroll">
              <table className="hf-table">
                <thead>
                  <tr>
                    <th>{t('TICKET')}</th>
                    <th>{t('LOCATION')}</th>
                    <th>{t('CATEGORY')}</th>
                    <th>{t('STATUS')}</th>
                    <th>{t('ACTION')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const needsReview = item.status === 'Reported';
                    return (
                      <tr key={item.id}>
                        <td className="hf-ticket-code">{item.ticket_code}</td>
                        <td>{item.location_label}</td>
                        <td>{tv(item.category)}</td>
                        <td>
                          <StatusBadge value={item.status} />
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`hf-btn hf-btn-sm ${
                              needsReview ? 'hf-btn-primary' : 'hf-btn-secondary'
                            }`}
                            onClick={() => navigate(`/warden/complaints/${item.id}`)}
                          >
                            {needsReview ? t('Review') : t('View details')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
