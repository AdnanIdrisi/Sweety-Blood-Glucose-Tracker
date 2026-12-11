import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import {
  createReading,
  deleteReading,
  getReadings,
  updateReading,
} from '../services/readingService.js';
import { getTodayUtcDateString } from '../utils/dateUtils.js';
import { extractApiError } from '../utils/formatters.js';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmModal from '../components/common/ConfirmModal.jsx';
import ReadingForm from '../components/readings/ReadingForm.jsx';
import ReadingList from '../components/readings/ReadingList.jsx';
import Pagination from '../components/readings/Pagination.jsx';

export default function Readings() {
  const { showToast } = useToast();
  const today = getTodayUtcDateString();

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filterDate, setFilterDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getReadings({
        page,
        limit: 20,
        date: filterDate || undefined,
      });
      setReadings(data.readings);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, [page, filterDate]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  async function handleFormSubmit(payload) {
    setSaving(true);
    setFormError('');
    try {
      if (editingReading) {
        await updateReading(editingReading.id, payload);
        showToast('Reading updated successfully.');
      } else {
        await createReading(payload);
        showToast('Reading added successfully.');
      }
      setShowForm(false);
      setEditingReading(null);
      await loadReadings();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to save reading.');
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteReading(deleteTarget.id);
      showToast('Reading deleted.');
      setDeleteTarget(null);
      await loadReadings();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete reading.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Glucose Readings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add, edit, filter, and review your recorded blood glucose levels.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingReading(null);
            setFormError('');
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {showForm && !editingReading ? 'Close Form' : 'Add Reading'}
        </button>
      </div>

      {showForm || editingReading ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            {editingReading ? 'Edit Glucose Reading' : 'New Glucose Reading'}
          </h2>
          <ReadingForm
            initialData={editingReading}
            onSubmit={handleFormSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingReading(null);
              setFormError('');
            }}
            loading={saving}
            serverError={formError}
          />
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label htmlFor="filter-date" className="text-sm font-medium text-slate-700">
          Filter by date:
        </label>
        <input
          id="filter-date"
          type="date"
          max={today}
          value={filterDate}
          onChange={(e) => {
            setPage(1);
            setFilterDate(e.target.value);
          }}
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none"
        />
        {filterDate ? (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setFilterDate('');
            }}
            className="text-sm font-medium text-teal-600 hover:text-teal-700"
          >
            Clear filter
          </button>
        ) : null}
      </div>

      {loading ? (
        <Spinner label="Loading readings..." />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : readings.length === 0 ? (
        <EmptyState
          title={filterDate ? 'No readings for this date' : 'No readings yet'}
          description={
            filterDate
              ? 'Try clearing the date filter or add a reading for this date.'
              : 'Click "Add Reading" to record your first blood glucose measurement.'
          }
        />
      ) : (
        <div className="space-y-4">
          <ReadingList
            readings={readings}
            onEdit={(reading) => {
              setShowForm(false);
              setFormError('');
              setEditingReading(reading);
            }}
            onDelete={(reading) => setDeleteTarget(reading)}
          />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Reading"
        message="Are you sure you want to delete this glucose reading? This action cannot be undone."
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
