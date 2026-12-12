import { useCallback, useEffect, useState } from 'react';
import { Trash2, UserPlus, Users } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import {
  assignPatientByEmail,
  getAssignedPatients,
  getPatientDailyReport,
  getPatientMonthlyTrend,
  getPatientMonthToDateReport,
  getPatientPreviousMonthReport,
  unassignPatient,
} from '../../services/doctorService.js';
import { extractApiError } from '../../utils/formatters.js';
import Spinner from '../../components/common/Spinner.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import ReportView from '../../components/reports/ReportView.jsx';

export default function DoctorPatients() {
  const { showToast } = useToast();

  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAssignedPatients();
      setPatients(list);
      setSelectedPatient((prev) => {
        if (prev && list.some((p) => p.id === prev.id)) return prev;
        return list[0] || null;
      });
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load assigned patients.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  async function handleAssign(e) {
    e.preventDefault();
    setAssignError('');
    if (!emailInput.trim()) {
      setAssignError('Please enter a patient email address.');
      return;
    }

    setAssigning(true);
    try {
      const patient = await assignPatientByEmail(emailInput.trim());
      showToast(`Assigned ${patient.name} to your patient list.`);
      setEmailInput('');
      setSelectedPatient(patient);
      await loadPatients();
    } catch (err) {
      setAssignError(extractApiError(err, 'Unable to assign patient.'));
    } finally {
      setAssigning(false);
    }
  }

  async function handleConfirmRemove() {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await unassignPatient(removeTarget.id);
      showToast(`Unassigned ${removeTarget.name}.`);
      setRemoveTarget(null);
      await loadPatients();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to unassign patient.'), 'error');
    } finally {
      setRemoving(false);
    }
  }

  const fetchDaily = useCallback(
    (date) => getPatientDailyReport(selectedPatient.id, date),
    [selectedPatient]
  );
  const fetchMonthToDate = useCallback(
    (date) => getPatientMonthToDateReport(selectedPatient.id, date),
    [selectedPatient]
  );
  const fetchPreviousMonth = useCallback(
    (date) => getPatientPreviousMonthReport(selectedPatient.id, date),
    [selectedPatient]
  );
  const fetchMonthlyTrend = useCallback(
    (month) => getPatientMonthlyTrend(selectedPatient.id, month),
    [selectedPatient]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Assigned Patients</h1>
        <p className="mt-1 text-sm text-slate-500">
          Assign patients by email and review their daily and monthly blood glucose reports.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-3" noValidate>
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Enter patient email (e.g. demo@sweety.app)"
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          <button
            type="submit"
            disabled={assigning}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {assigning ? 'Assigning...' : 'Assign Patient'}
          </button>
        </form>

        {assignError ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {assignError}
          </div>
        ) : null}

        {loading ? (
          <Spinner label="Loading assigned patients..." />
        ) : patients.length === 0 ? (
          <EmptyState
            title="No assigned patients yet"
            description="Enter a patient's registered email above to assign them to your care list."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {patients.map((patient) => {
              const isSelected = selectedPatient?.id === patient.id;
              return (
                <div
                  key={patient.id}
                  onClick={() => setSelectedPatient(patient)}
                  className={`cursor-pointer rounded-xl border p-4 flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/60'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                      <Users className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{patient.name}</p>
                      <p className="text-xs text-slate-500 truncate">{patient.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Unassign ${patient.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setRemoveTarget(patient);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedPatient ? (
        <ReportView
          title={`${selectedPatient.name}'s Glucose Reports`}
          subtitle={`Read-only clinical overview for ${selectedPatient.email}`}
          fetchDaily={fetchDaily}
          fetchMonthToDate={fetchMonthToDate}
          fetchPreviousMonth={fetchPreviousMonth}
          fetchMonthlyTrend={fetchMonthlyTrend}
        />
      ) : null}

      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Unassign Patient"
        message={`Remove ${removeTarget?.name || 'this patient'} from your assigned list? Their readings will not be deleted.`}
        confirmLabel="Unassign"
        loading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
