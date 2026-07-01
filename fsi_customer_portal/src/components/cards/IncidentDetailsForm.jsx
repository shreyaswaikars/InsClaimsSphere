import { useState } from 'react';
import { useChatStore } from '../../store/chatStore.js';

const SEVERITIES = ['Minor Loss', 'Moderate Loss', 'Severe Loss', 'Total Loss'];

export function IncidentDetailsForm() {
  const submitDetails = useChatStore(s => s.submitDetails);
  const [severity, setSeverity] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [policeReport, setPoliceReport] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!severity) { setError('Please select a severity level.'); return; }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      setError('Please enter a valid claim amount.'); return;
    }
    if (!description.trim()) { setError('Please describe the incident.'); return; }
    setError('');
    submitDetails({ severity, amount, description, policeReport });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm w-full">
      <div className="bg-blue-600 px-4 py-3">
        <span className="text-white font-semibold text-sm">Incident Details</span>
      </div>
      <div className="p-4 space-y-4">
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1.5">Severity</p>
          <div className="grid grid-cols-2 gap-2">
            {SEVERITIES.map(s => (
              <button key={s} onClick={() => setSeverity(s)}
                className={`text-xs px-3 py-2 rounded-lg border font-medium transition-colors ${
                  severity === s
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                }`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">Claim Amount (USD)</label>
          <input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)}
            placeholder="e.g. 5000"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">Describe what happened</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)}
            rows={3} placeholder="Briefly describe the incident…"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={policeReport} onChange={e => setPoliceReport(e.target.checked)}
            className="h-4 w-4 accent-blue-600" />
          <span className="text-xs text-slate-600">A police report was filed</span>
        </label>
        {error && <p className="text-xs text-red-500">{error}</p>}
        <button onClick={handleSubmit}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 rounded-xl transition-colors">
          Continue
        </button>
      </div>
    </div>
  );
}
