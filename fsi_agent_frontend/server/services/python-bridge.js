const { spawn } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const AGENT_PATH = process.env.AGENT_APP_PATH || path.join(__dirname, '../../../fsi_agent_app');
const PYTHON = process.env.PYTHON_PATH || 'python3';

// Track running jobs: claim_id -> { status, output, error, startedAt }
const jobs = new Map();

function runOrchestrator(customerId, claimId) {
  const key = claimId;
  if (jobs.has(key) && jobs.get(key).status === 'running') {
    return { alreadyRunning: true };
  }

  const job = { status: 'running', output: '', error: '', startedAt: new Date().toISOString() };
  jobs.set(key, job);

  const proc = spawn(PYTHON, ['main.py', '--customer_id', customerId, '--claim_id', claimId], {
    cwd: AGENT_PATH,
    env: { ...process.env },
  });

  proc.stdout.on('data', d => { job.output += d.toString(); });
  proc.stderr.on('data', d => { job.error += d.toString(); });
  proc.on('close', code => {
    job.status = code === 0 ? 'completed' : 'failed';
    job.exitCode = code;
    job.endedAt = new Date().toISOString();
  });

  return { started: true, claimId };
}

function getJobStatus(claimId) {
  return jobs.get(claimId) || null;
}

module.exports = { runOrchestrator, getJobStatus };
