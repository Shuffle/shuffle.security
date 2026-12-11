import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPagerSettings,
  savePagerSettings,
  triggerIncomingPagerCall,
  dismissPagerCall,
  getActiveCallIncident,
  dispatchCriticalPage,
} from './pagerNotificationService';

describe('pagerNotificationService (on-call paging & auto-escalation)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    dismissPagerCall();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('persists and merges pager settings in localStorage', () => {
    const defaults = getPagerSettings();
    expect(defaults.autoEscalateTimeoutSeconds).toBe(60);
    expect(defaults.pagerCallingEnabled).toBe(false);

    const updated = savePagerSettings({
      pagerCallingEnabled: true,
      autoEscalateTimeoutSeconds: 45,
    });
    expect(updated.pagerCallingEnabled).toBe(true);
    expect(updated.autoEscalateTimeoutSeconds).toBe(45);
    expect(getPagerSettings().autoEscalateTimeoutSeconds).toBe(45);
  });

  it('triggers incoming pager call and auto-escalates after timeout when enabled', () => {
    savePagerSettings({
      pagerCallingEnabled: true,
      sirenSoundEnabled: false,
      vibrationEnabled: false,
      autoEscalateTimeoutSeconds: 30,
    });

    const incomingSpy = vi.fn();
    const escalatedSpy = vi.fn();
    window.addEventListener('shuffle:incoming-pager-call', incomingSpy);
    window.addEventListener('shuffle:pager-call-escalated', escalatedSpy);

    triggerIncomingPagerCall({
      id: 'inc-pager-1',
      title: 'Critical Alert',
      severity: 'critical',
      tier: 'tier1',
    });

    expect(incomingSpy).toHaveBeenCalledTimes(1);
    expect(getActiveCallIncident()?.id).toBe('inc-pager-1');

    vi.advanceTimersByTime(30_000);

    expect(escalatedSpy).toHaveBeenCalledTimes(1);
    expect(getActiveCallIncident()).toBeNull();

    window.removeEventListener('shuffle:incoming-pager-call', incomingSpy);
    window.removeEventListener('shuffle:pager-call-escalated', escalatedSpy);
  });

  it('cancels auto-escalate timer when call is dismissed/acknowledged', () => {
    savePagerSettings({
      pagerCallingEnabled: true,
      sirenSoundEnabled: false,
      vibrationEnabled: false,
      autoEscalateTimeoutSeconds: 30,
    });

    const escalatedSpy = vi.fn();
    window.addEventListener('shuffle:pager-call-escalated', escalatedSpy);

    triggerIncomingPagerCall({
      id: 'inc-pager-2',
      title: 'Critical Alert 2',
      severity: 'critical',
    });

    dismissPagerCall('inc-pager-2');
    vi.advanceTimersByTime(60_000);

    expect(escalatedSpy).not.toHaveBeenCalled();
    expect(getActiveCallIncident()).toBeNull();

    window.removeEventListener('shuffle:pager-call-escalated', escalatedSpy);
  });

  it('dispatches critical page to /api/v1/functions/pager', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify({ success: true, dispatched_to: 1 }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await dispatchCriticalPage({
      incidentId: 'inc-99',
      title: 'Ransomware Detected',
      tier: 2,
      autoEscalateSeconds: 60,
    });

    expect(res.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error('Expected the pager request to be sent');
    const [url, init] = call;
    expect(url).toContain('/api/v1/functions/pager');
    const body = JSON.parse(String(init?.body));
    expect(body.type).toBe('critical');
    expect(body.tier).toBe(2);
    expect(body.auto_escalate_seconds).toBe(60);
    expect(body.incident_id).toBe('inc-99');
  });
});
