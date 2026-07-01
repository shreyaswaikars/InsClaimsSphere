import { create } from 'zustand';
import { io } from 'socket.io-client';

const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });

export const useLiveStore = create((set, get) => ({
  connected: false,
  liveClaims: [],
  liveDecisions: [],
  notifications: [],

  init() {
    socket.on('connect', () => set({ connected: true }));
    socket.on('disconnect', () => set({ connected: false }));

    socket.on('new_claim', (claim) => {
      set(s => ({
        liveClaims: [claim, ...s.liveClaims].slice(0, 20),
        notifications: [{ id: claim.claim_id, type: 'claim', message: `New claim ${claim.claim_id} — ${claim.incident_type}`, ts: claim.timestamp }, ...s.notifications].slice(0, 10),
      }));
    });

    socket.on('new_decision', (decision) => {
      set(s => ({
        liveDecisions: [decision, ...s.liveDecisions].slice(0, 20),
        notifications: [{ id: decision.decision_id, type: 'decision', message: `Decision: ${decision.outcome} for ${decision.claim_id}`, ts: decision.created_at }, ...s.notifications].slice(0, 10),
      }));
    });
  },

  clearNotifications() {
    set({ notifications: [] });
  },
}));
