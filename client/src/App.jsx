import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import api from './services/api.js';

function PlaceholderHome() {
  const [health, setHealth] = useState({ status: 'checking', message: 'Connecting to API...' });

  useEffect(() => {
    let active = true;

    api
      .get('/health')
      .then((res) => {
        if (!active) return;
        setHealth({
          status: 'connected',
          message: `${res.data.message} (DB: ${res.data.data?.database || 'ok'})`,
        });
      })
      .catch((err) => {
        if (!active) return;
        setHealth({
          status: 'error',
          message: err.response?.data?.message || err.message || 'Unable to reach backend API',
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const badgeStyles =
    health.status === 'connected'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : health.status === 'error'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-sky-50 text-sky-700 border-sky-200';

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <section className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold text-slate-900">Sweety</h1>
          <span className={`px-3 py-1 text-xs font-medium rounded-full border ${badgeStyles}`}>
            {health.status === 'connected'
              ? 'API Connected'
              : health.status === 'error'
                ? 'API Unreachable'
                : 'Checking...'}
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Blood Glucose Tracker — Phase 1 project initialization complete.
        </p>
        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
          <span className="font-medium text-slate-900">Backend Health: </span>
          {health.message}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<PlaceholderHome />} />
      </Routes>
    </BrowserRouter>
  );
}
