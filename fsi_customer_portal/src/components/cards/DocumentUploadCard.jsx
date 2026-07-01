import { useState } from 'react';
import { Upload, CheckCircle, FileText } from 'lucide-react';
import { useChatStore } from '../../store/chatStore.js';

const DOC_LABELS = {
  claim_form:      'Claim Form',
  medical_report:  'Medical Report',
  id_document:     'ID Document',
  repair_estimate: 'Repair Estimate',
  photos:          'Photos',
  police_report:   'Police Report',
};

export function DocumentUploadCard({ cardData }) {
  const { requiredDocs } = cardData;
  const pendingFiles    = useChatStore(s => s.pendingFiles);
  const setFile         = useChatStore(s => s.setFile);
  const proceedToReview = useChatStore(s => s.proceedToReview);
  const [error, setError] = useState('');

  const allUploaded = requiredDocs.every(d => pendingFiles[d]);

  const handleFile = (docType, e) => {
    const file = e.target.files?.[0];
    if (file) setFile(docType, file);
  };

  const handleContinue = () => {
    if (!allUploaded) { setError('Please upload all required documents.'); return; }
    setError('');
    proceedToReview();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm w-full">
      <div className="bg-blue-600 px-4 py-3 flex items-center gap-2">
        <Upload size={16} className="text-white" />
        <span className="text-white font-semibold text-sm">Upload Documents</span>
      </div>
      <div className="p-4 space-y-3">
        {requiredDocs.map(docType => {
          const file = pendingFiles[docType];
          return (
            <div key={docType} className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition-colors ${
              file ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                {file
                  ? <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                  : <FileText size={16} className="text-slate-400 shrink-0" />
                }
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-700">{DOC_LABELS[docType] || docType}</p>
                  {file && <p className="text-xs text-slate-400 truncate max-w-[140px]">{file.name}</p>}
                </div>
              </div>
              <label className="cursor-pointer text-xs text-blue-600 hover:text-blue-700 font-medium shrink-0 ml-2">
                {file ? 'Change' : 'Upload'}
                <input type="file" className="hidden" onChange={e => handleFile(docType, e)} accept="*/*" />
              </label>
            </div>
          );
        })}
        {error && <p className="text-xs text-red-500">{error}</p>}
        <button onClick={handleContinue} disabled={!allUploaded}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium py-2.5 rounded-xl transition-colors">
          Continue to Review
        </button>
      </div>
    </div>
  );
}
