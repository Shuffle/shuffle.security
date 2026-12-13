// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import UsecaseAlluvialDiagram from './UsecaseAlluvialDiagram';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const requests = vi.hoisted(() => ({
  cache: null as null | { allApps: { id: string; name: string; icon: string; hasValidAuth: boolean; isActiveOnly: boolean }[]; ts: number },
  auth: undefined as undefined | ((response: Response) => void),
  apps: undefined as undefined | ((response: Response) => void),
  workflows: undefined as undefined | ((data: unknown[]) => void),
}));
vi.mock('./appsFetchCache', () => ({
  getAlluvialCache: () => requests.cache,
  setAlluvialCache: vi.fn(),
  fetchAppsCached: (url: string) => new Promise<Response>(resolve => {
    if (url.endsWith('/authentication')) requests.auth = resolve;
    else requests.apps = resolve;
  }),
  fetchWorkflowsCached: () => new Promise<unknown[]>(resolve => { requests.workflows = resolve; }),
}));
vi.mock('@shuffleio/shuffle-mcps', () => ({
  useAppDetailOptional: () => null,
  getApiUrl: (path: string) => path,
  getAuthHeader: () => ({}),
}));
vi.mock('@/hooks/useWorkflowHealth', () => ({
  useWorkflowHealth: () => ({ workflows: [], getWorkflowHealth: () => null }),
}));
vi.mock('./Usecases', () => ({ TOOL_CATEGORIES: [] }));
vi.mock('@/lib/router-compat', () => ({
  Link: 'a', useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

let root: Root;
let container: HTMLDivElement;
async function openChart(variant: 'overview' | 'standard' | 'notifications' | 'locked' = 'overview') {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root.render(<UsecaseAlluvialDiagram
    isLoggedIn hideAddControls
    sourceCategory={variant === 'notifications' || variant === 'locked' ? 'case_management' : 'email'}
    targetCategory={variant === 'notifications' ? 'communication' : 'case_management'}
    lockSource={variant === 'locked'}
    {...(variant === 'overview' ? { overview: { sources: ['email' as const], outcomes: [{ label: 'Handle Phishing', kinds: ['email' as const] }] } } : {})}
  />));
  return container.querySelector('[aria-label="Usecase alluvial diagram"]')!;
}
afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  requests.cache = null;
});

describe('Progressive Alluvial loading', () => {
  it('shows loading bubbles on both sides and keeps the webhook pending until workflows arrive', async () => {
    const chart = await openChart('standard');
    const svg = chart.querySelector('svg');
    expect(chart.querySelectorAll('[aria-label="Loading source tool"]')).toHaveLength(3);
    expect(chart.querySelectorAll('[aria-label="Loading destination tool"]')).toHaveLength(2);
    await act(async () => requests.apps?.(new Response(JSON.stringify([
      { id: 'gmail', name: 'Gmail', activated: true, large_image: '/gmail.png' },
      { id: 'jira', name: 'Jira', activated: true, large_image: '/jira.png' },
    ]))));
    expect(chart.querySelector('img[alt="Gmail"]')).not.toBeNull();
    expect(chart.querySelector('img[alt="Jira"]')).not.toBeNull();
    expect(chart.querySelectorAll('[aria-label="Loading source tool"]')).toHaveLength(1);
    expect(chart.querySelector('[aria-label="Loading destination tool"]')).toBeNull();
    expect(chart.querySelector('[aria-label="Loading Jira logo"]')).not.toBeNull();
    await act(async () => requests.workflows?.([]));
    expect(chart.querySelector('[aria-label="Loading source tool"]')).toBeNull();
    expect(chart.querySelector('svg')).toBe(svg);
  });

  it.each(['notifications', 'locked'] as const)('preserves the fixed source layout for %s while destinations load', async variant => {
    const chart = await openChart(variant);
    expect(chart.querySelector('[aria-label="Loading source tool"]')).toBeNull();
    expect(chart.querySelectorAll('[aria-label="Loading destination tool"]')).toHaveLength(2);
    await act(async () => {
      requests.apps?.(new Response('[]'));
      requests.auth?.(new Response('[]'));
      requests.workflows?.([]);
    });
    expect(chart.querySelector('.shuffle-alluvial-slot')).toBeNull();
    expect(chart.getAttribute('aria-busy')).toBe('false');
  });

  it('renders the real chart immediately while every data read is pending', async () => {
    const chart = await openChart();
    expect(chart.getAttribute('aria-busy')).toBe('true');
    expect(chart.querySelector('svg')).not.toBeNull();
    expect(chart.textContent).toContain('Handle Phishing');
    expect(chart.querySelectorAll('.shuffle-alluvial-slot')).toHaveLength(1);
    expect(chart.querySelector('.shuffle-alluvial-node')).toBeNull();
  });

  it('renders a tool before authentication and workflows finish without replacing the chart', async () => {
    const chart = await openChart();
    const svg = chart.querySelector('svg');
    await act(async () => requests.apps?.(new Response(JSON.stringify([
      { id: 'gmail', name: 'Gmail', activated: true, large_image: '/gmail.png' },
    ]))));
    expect(chart.querySelector('img[alt="Gmail"]')).not.toBeNull();
    expect(chart.querySelector('.shuffle-alluvial-slot')).toBeNull();
    expect(chart.querySelector('img[alt="Gmail"]')!.closest('.shuffle-alluvial-node')).not.toBeNull();
    expect(chart.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('[aria-label="Usecase alluvial diagram"]')).toBe(chart);
    expect(chart.querySelector('svg')).toBe(svg);
  });

  it('retains cached authenticated tools while only the active-app refresh has completed', async () => {
    requests.cache = { ts: 0, allApps: [{ id: 'gmail', name: 'Gmail', icon: '/gmail.png', hasValidAuth: true, isActiveOnly: false }] };
    const chart = await openChart();
    const image = chart.querySelector('img[alt="Gmail"]');
    expect(image).not.toBeNull();
    await act(async () => requests.apps?.(new Response('[]')));
    expect(chart.querySelector('img[alt="Gmail"]')).toBe(image);
  });

  it('keeps a loading bubble until the tool logo has actually loaded', async () => {
    const chart = await openChart();
    await act(async () => requests.apps?.(new Response(JSON.stringify([
      { id: 'gmail', name: 'Gmail', activated: true, large_image: '/gmail.png' },
    ]))));
    const image = chart.querySelector('img[alt="Gmail"]')!;
    expect(chart.querySelector('[aria-label="Loading Gmail logo"]')).not.toBeNull();
    await act(async () => image.dispatchEvent(new Event('load')));
    expect(chart.querySelector('[aria-label="Loading Gmail logo"]')).toBeNull();
    expect(chart.querySelector('img[alt="Gmail"]')).toBe(image);
  });


});