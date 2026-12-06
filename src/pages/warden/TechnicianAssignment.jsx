import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  assignTechnicianToComplaint,
  fetchComplaintById,
  fetchTechniciansWithWorkload,
  formatFriendlyError
} from '../../services/api';

const CATEGORY_TO_SPECIALTY = {
  Water: 'Plumbing',
  Electricity: 'Electrical',
  Furniture: 'Carpentry',
  Cleaning: 'Cleaning',
  'AC / Fan': 'AC / Fan',
  Internet: 'IT Support',
  'Other / Not listed': 'All'
};

export function TechnicianAssignment() {
  const { id } = useParams();
  const { lang, t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [selectedTechId, setSelectedTechId] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [comp, techs] = await Promise.all([
        fetchComplaintById(id),
        fetchTechniciansWithWorkload()
      ]);
      setComplaint(comp);
      setTechnicians(techs);
      const suggestedSpec = CATEGORY_TO_SPECIALTY[comp.category] || 'All';
      const hasMatching = techs.some((item) => item.techInfo?.specialty === suggestedSpec);
      setSpecialtyFilter(hasMatching ? suggestedSpec : 'All');
      setSelectedTechId(comp.assigned_technician_id || techs[0]?.id || '');
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredTechs = useMemo(() => {
    return technicians.filter((tech) => {
      const spec = tech.techInfo?.specialty || 'General';
      const avail = tech.techInfo?.availability || 'Available';
      if (specialtyFilter !== 'All' && spec !== specialtyFilter) return false;
      if (availabilityFilter !== 'All' && avail !== availabilityFilter) return false;
      return true;
    });
  }, [technicians, specialtyFilter, availabilityFilter]);

  const handleConfirm = async () => {
    if (!selectedTechId) {
      setError(t('Please select a technician from the table before confirming.'));
      return;
    }
    setAssigning(true);
    setError('');
    try {
      await assignTechnicianToComplaint({
        complaintId: id,
        technicianId: selectedTechId,
        priority: complaint?.priority
      });
      addToast(t('Technician assigned to {code}.', { code: complaint?.ticket_code }));
      navigate(`/warden/complaints/${id}`, { replace: true });
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setAssigning(false);
    }
  };

  const requiredSpecialty = CATEGORY_TO_SPECIALTY[complaint?.category] || 'General';

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button
            type="button"
            className="back-link"
            onClick={() => navigate(`/warden/complaints/${id}`)}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('Complaint details')}</span>
          </button>
          <p className="eyebrow">{t('wardenWorkspace')}</p>
          <h1 className="page-title">{t('Technician Assignment')}</h1>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : (
          <div className="stack-lg">
            <section className="hf-card stack-md">
              <div>
                <h2 className="hf-card-title" style={{ margin: 0 }}>
                  {t('Complaint ID: {code} . {title}', {
                    code: complaint?.ticket_code,
                    title: complaint?.title
                  })}
                </h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  {t('Required specialty: {specialty}', {
                    specialty: tv(requiredSpecialty)
                  })}
                </p>
              </div>

              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="ta-spec">
                    {t('Specialty')}
                  </label>
                  <select
                    id="ta-spec"
                    className="hf-select"
                    value={specialtyFilter}
                    onChange={(e) => setSpecialtyFilter(e.target.value)}
                  >
                    <option value="All">{t('All specialties')}</option>
                    <option value="Plumbing">{tv('Plumbing')}</option>
                    <option value="Electrical">{tv('Electrical')}</option>
                    <option value="Carpentry">{tv('Carpentry')}</option>
                    <option value="Cleaning">{tv('Cleaning')}</option>
                    <option value="AC / Fan">{tv('AC / Fan')}</option>
                    <option value="IT Support">{tv('IT Support')}</option>
                  </select>
                </div>

                <div className="hf-field">
                  <label className="hf-label" htmlFor="ta-avail">
                    {t('Availability')}
                  </label>
                  <select
                    id="ta-avail"
                    className="hf-select"
                    value={availabilityFilter}
                    onChange={(e) => setAvailabilityFilter(e.target.value)}
                  >
                    <option value="All">{t('All')}</option>
                    <option value="Available">{tv('Available')}</option>
                    <option value="Busy">{tv('Busy')}</option>
                  </select>
                </div>
              </div>
            </section>

            {filteredTechs.length === 0 ? (
              <div className="hf-alert hf-alert-warning">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={18} />
                  <span>
                    {t(
                      'Needs Attention: No technicians match the selected specialty and availability filter. Switch Specialty to "All specialties" to reassign cross-team staff.'
                    )}
                  </span>
                </div>
              </div>
            ) : (
              <section className="hf-table-card">
                <div className="hf-table-card-head">
                  <div className="hf-table-card-head-left">
                    <div className="hf-header-counts" aria-label={t('Choose an appropriate technician')}>
                      <span className="hf-orange-pill">{t('Matching: {count}', { count: filteredTechs.length })}</span>
                      <span className="hf-orange-pill">
                        {t('Available: {count}', {
                          count: filteredTechs.filter(
                            (tech) => (tech.techInfo?.availability || 'Available') === 'Available'
                          ).length
                        })}
                      </span>
                    </div>
                    <h2>{t('Choose an appropriate technician')}</h2>
                  </div>
                </div>
                <div className="hf-table-scroll">
                  <table className="hf-table">
                    <thead>
                      <tr>
                        <th>{t('SELECT')}</th>
                        <th>{t('TECHNICIAN')}</th>
                        <th>{t('WORKLOAD')}</th>
                        <th>{t('AVAILABILITY')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTechs.map((tech) => (
                        <tr
                          key={tech.id}
                          className="clickable"
                          onClick={() => setSelectedTechId(tech.id)}
                        >
                          <td>
                            <input
                              type="radio"
                              name="selected_technician"
                              checked={selectedTechId === tech.id}
                              onChange={() => setSelectedTechId(tech.id)}
                              aria-label={`Select ${tech.full_name}`}
                            />
                          </td>
                          <td className="hf-ticket-code">
                            {tech.full_name}
                            <div style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                              {tv(tech.techInfo?.specialty || 'General')}
                            </div>
                          </td>
                          <td>
                            {lang === 'ur'
                              ? t('{count} active jobs', { count: tech.activeJobs })
                              : `${tech.activeJobs} active job${tech.activeJobs === 1 ? '' : 's'}`}
                          </td>
                          <td>
                            <StatusBadge value={tech.techInfo?.availability || 'Available'} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <div>
              <button
                type="button"
                className="hf-btn hf-btn-primary"
                disabled={!selectedTechId || assigning}
                onClick={handleConfirm}
              >
                {assigning ? t('Assigning...') : t('Confirm assignment')}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
