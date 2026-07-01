import { useEffect, useState, useCallback } from 'react';
import { claims as claimsApi } from '../lib/api';

export function useAgentPoll(claimId, enabled = false) {
  const [job, setJob] = useState(null);
  const [decision, setDecision] = useState(null);
  const [polling, setPolling] = useState(false);

  const startPolling = useCallback(() => setPolling(true), []);
  const stopPolling = useCallback(() => setPolling(false), []);

  useEffect(() => {
    if (!claimId || !polling) return;

    const interval = setInterval(async () => {
      try {
        const [jobStatus, decisionData] = await Promise.all([
          claimsApi.jobStatus(claimId),
          claimsApi.decision(claimId),
        ]);
        setJob(jobStatus);
        if (decisionData.decision) {
          setDecision(decisionData);
          if (jobStatus.status === 'completed' || jobStatus.status === 'failed') {
            setPolling(false);
          }
        }
      } catch (err) {
        console.error('[useAgentPoll]', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [claimId, polling]);

  return { job, decision, polling, startPolling, stopPolling };
}
