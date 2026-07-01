import { CheckCircle, XCircle } from 'lucide-react';

const REQUIRED_DOCS = {
  Health:   ['claim_form', 'medical_report', 'id_document'],
  Property: ['claim_form', 'repair_estimate', 'photos', 'police_report'],
  Auto:     ['claim_form', 'repair_estimate', 'police_report'],
  General:  ['claim_form', 'id_document'],
};

export function DocumentChecklist({ incidentType, submittedDocs = [] }) {
  const required = REQUIRED_DOCS[incidentType] || REQUIRED_DOCS.General;
  const submitted = new Set(submittedDocs);
  const missing = required.filter(d => !submitted.has(d));

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-800">Document Checklist</h3>
        <span className={`text-xs font-medium px-2 py-0.5 rounded ${missing.length === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {missing.length === 0 ? 'Complete' : `${missing.length} missing`}
        </span>
      </div>
      <p className="text-xs text-slate-400 mb-3">Type: <strong>{incidentType || 'General'}</strong></p>
      <div className="space-y-2">
        {required.map(doc => {
          const ok = submitted.has(doc);
          return (
            <div key={doc} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm ${ok ? 'bg-emerald-50' : 'bg-red-50'}`}>
              {ok ? (
                <CheckCircle size={14} className="text-emerald-500 shrink-0" />
              ) : (
                <XCircle size={14} className="text-red-500 shrink-0" />
              )}
              <span className={`capitalize ${ok ? 'text-emerald-700' : 'text-red-700'}`}>
                {doc.replace(/_/g, ' ')}
              </span>
            </div>
          );
        })}
      </div>
      {submittedDocs.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <p className="text-xs text-slate-500">Submitted ({submittedDocs.length}): {submittedDocs.map(d => d.replace(/_/g, ' ')).join(', ')}</p>
        </div>
      )}
    </div>
  );
}
