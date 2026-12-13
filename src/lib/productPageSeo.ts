import { routeMeta } from '@/lib/routeMeta';

/**
 * Product pages that live behind sign-in but are described publicly, so search
 * engines and signed-out visitors learn what each one does. Only feature pages
 * belong here: pages for one record (an incident, a host, a run) and account
 * pages (admin, settings, onboarding, sign-in steps) stay out of search.
 */
export interface ProductPage {
  /** Exact address of the page, without a trailing slash. */
  path: string;
  /** Search result title; the site name is appended. */
  title: string;
  /** Visible heading on the public description. */
  heading: string;
  /** Search result description, at most 160 characters. */
  description: string;
  /** One paragraph explaining the page to someone who has never used it. */
  summary: string;
  /** What a signed-in user can do on the page. */
  points: string[];
}

export const PUBLIC_PRODUCT_PAGES: ProductPage[] = [
  {
    path: '/incidents',
    title: 'Security Incident Management',
    heading: 'Incidents',
    description:
      'Triage, investigate and resolve security incidents in one queue, with alerts and cases combined, automation, and AI agents working alongside analysts.',
    summary:
      'Incidents is the working queue of Shuffle Security. Alerts and cases from email, SIEM, EDR and other tools arrive as incidents in the open OCSF format, so every team works from one list.',
    points: [
      'Filter and sort incidents by status, severity, assignee, label and time.',
      'Open an incident to see its timeline, observables, correlations, tasks and stakeholders.',
      'Assign incidents to analysts or to an AI agent, and track response and resolution targets.',
      'Merge related incidents and follow suggestions for incidents that share indicators.',
    ],
  },
  {
    path: '/incidents/observables',
    title: 'Incident Observables and Indicators',
    heading: 'Observables',
    description:
      'Review the IP addresses, domains, file hashes and other observables extracted from incidents, with threat intelligence context for each one.',
    summary:
      'Observables collects every indicator found in your incidents in one place, deduplicated, so you can see which ones recur and which ones are known to be malicious.',
    points: [
      'See each observable with the incidents it appeared in.',
      'Look up observables against your connected threat intelligence tools.',
      'Ignore noisy observables so they stop cluttering investigations.',
    ],
  },
  {
    path: '/incidents/response-actions',
    title: 'Incident Response Actions',
    heading: 'Response actions',
    description:
      'Choose which response actions analysts and AI agents may run during an incident, such as isolating a host or blocking an indicator.',
    summary:
      'Response actions controls what can be done from inside an incident. Each action runs through your connected tools, and you decide who is allowed to use it.',
    points: [
      'Enable response actions per connected tool.',
      'Decide which actions an AI agent may run on its own and which need approval.',
      'Run actions directly from an incident or from a monitored host.',
    ],
  },
  {
    path: '/incidents/templates',
    title: 'Incident and Case Templates',
    heading: 'Case templates',
    description:
      'Create reusable incident and case templates with predefined tasks, so every response of the same kind follows the same steps.',
    summary:
      'Case templates turn a repeatable response into a checklist. Apply a template to an incident and its tasks are created for the team to work through.',
    points: [
      'Define tasks once and reuse them for every incident of that type.',
      'Keep responses consistent across analysts and tenants.',
      'Adjust templates as your process changes.',
    ],
  },
  {
    path: '/incidents/custom-fields',
    title: 'Custom Incident Fields',
    heading: 'Custom fields',
    description:
      'Add your own fields to incidents so they carry the information your organization needs for triage, reporting and automation.',
    summary:
      'Custom fields extend incidents with data specific to your organization, such as a business unit or a customer reference, without changing the underlying format.',
    points: [
      'Define fields that appear on every incident.',
      'Use custom fields when filtering and routing incidents.',
      'Fill fields in by hand or from automation.',
    ],
  },
  {
    path: '/detection',
    title: 'Threat Detection',
    heading: 'Detection',
    description:
      'Manage detection in Shuffle Security: Sigma rules, ingestion pipelines and threat intelligence feeds that turn raw security data into incidents.',
    summary:
      'Detection is where raw security data becomes incidents. It brings together detection rules, the pipelines that carry your data and the threat feeds used for correlation.',
    points: [
      'Write and deploy Sigma detection rules.',
      'Run pipelines that ingest and forward security data.',
      'Connect threat intelligence feeds for correlation and enrichment.',
    ],
  },
  {
    path: '/detection/sigma',
    title: 'Sigma Detection Rules',
    heading: 'Sigma rules',
    description:
      'Create, edit and deploy Sigma detection rules in Shuffle Security, with AI assistance for writing and refining rule logic.',
    summary:
      'Sigma rules is an editor and manager for detections written in the open Sigma format. Rules can be drafted with AI assistance, reviewed, and deployed to your pipelines.',
    points: [
      'Browse and search your Sigma rules in one table.',
      'Generate or refine a rule with AI, and undo the change if it is not right.',
      'Enable, disable and deploy rules without leaving the page.',
    ],
  },
  {
    path: '/detection/pipelines',
    title: 'Detection Pipelines',
    heading: 'Detection pipelines',
    description:
      'Configure the pipelines and pipeline sensors that ingest, transform and forward security data for detection, built on Tenzir.',
    summary:
      'Detection pipelines carry security data from your sources into detection and storage. Pipeline sensors run the pipelines, and templates give you a starting point for common sources.',
    points: [
      'Start pipelines from templates for common data sources.',
      'See which pipelines and sensors are running and ready.',
      'Forward processed data to the tools that need it.',
    ],
  },
  {
    path: '/detection/threat-feeds',
    title: 'Threat Intelligence Feeds',
    heading: 'Threat feeds',
    description:
      'Connect threat intelligence feeds, including MISP, and use their indicators to correlate and enrich incidents automatically.',
    summary:
      'Threat feeds brings known indicators of compromise into Shuffle Security. When an incident contains an indicator from a feed, it is highlighted so analysts see it first.',
    points: [
      'Enable feeds and choose which indicator types to use.',
      'Highlight incidents that match a known indicator.',
      'Keep feeds current without manual imports.',
    ],
  },
  {
    path: '/assets',
    title: 'Asset Inventory',
    heading: 'Assets',
    description:
      'Keep an inventory of hosts, software, users and cloud resources in the open OCSF format, linked to the incidents and vulnerabilities that affect them.',
    summary:
      'Assets is an inventory of what you protect. Hosts, software, users and cloud resources are collected from your tools and monitors, and identified consistently across sources.',
    points: [
      'Browse assets by hosts, software, users and cloud resources.',
      'See which incidents and vulnerabilities involve an asset.',
      'Search installed software across monitored hosts.',
    ],
  },
  {
    path: '/users',
    title: 'Team Schedules and On-Call Notifications',
    heading: 'Users',
    description:
      'Manage users and roles, set team schedules, and register phones so the right person is notified when an incident needs attention.',
    summary:
      'Users is where your team is organized. It holds roles and access, the schedules that decide who is on call, and the devices that receive phone notifications.',
    points: [
      'Invite users and assign roles.',
      'Set team schedules so incidents reach whoever is on call.',
      'Register phones for notifications and send a test.',
      'Let an AI agent cover incidents outside working hours.',
    ],
  },
  {
    path: '/monitors/terminal',
    title: 'Remote Host Terminal',
    heading: 'Terminal',
    description:
      'Run remote commands and response actions on monitored hosts from the browser, for investigation and containment during an incident.',
    summary:
      'Terminal gives responders a command line on monitored hosts without leaving Shuffle Security, so a host can be inspected or contained while the incident is open.',
    points: [
      'Run commands on one host or across several.',
      'Use ready-made response actions for common steps.',
      'Keep a record of what was run and when.',
    ],
  },
  {
    path: '/dashboard',
    title: 'Security Operations Dashboard',
    heading: 'Dashboard',
    description:
      'A live overview of incidents, response targets, automation coverage, AI agent activity and vulnerabilities across your security operations.',
    summary:
      'The dashboard shows how your security operations are doing right now: what is open, what is breaching its targets, and how much of the work is automated.',
    points: [
      'Follow open incidents and response and resolution targets.',
      'See which usecases are automated and which tools are connected.',
      'Track what AI agents have handled and what is waiting for a person.',
    ],
  },
  {
    path: '/monitors',
    title: 'Host Monitors',
    heading: 'Host monitors',
    description:
      'Deploy host monitors to collect compliance, software, process and vulnerability data from endpoints, and run response actions on them.',
    summary:
      'Host monitors are lightweight agents on your endpoints. They report compliance, installed software and running processes, and let responders act on a host directly.',
    points: [
      'Deploy a monitor to a host with one command.',
      'Review compliance checks, software and processes per host.',
      'Open a terminal or run a response action on a host.',
    ],
  },
  {
    path: '/vulnerabilities',
    title: 'Vulnerability Management',
    heading: 'Vulnerabilities',
    description:
      'Track and prioritise vulnerabilities across monitored hosts, code and cloud resources, alongside the incidents and assets they affect.',
    summary:
      'Vulnerabilities gives an overview of known weaknesses across your environment, drawn from your scanners and host monitors, next to the assets they affect.',
    points: [
      'See vulnerabilities by severity and affected asset.',
      'Bring in findings from vulnerability scanners and host monitors.',
      'Connect vulnerabilities to incidents and remediation.',
    ],
  },
  {
    path: '/agents',
    title: 'AI Agent Activity',
    heading: 'Agent activity',
    description:
      'Monitor AI agent runs in your security operations: every decision, tool call and handoff, with approvals for high-impact actions.',
    summary:
      'Agent activity shows what AI agents are doing on your behalf. Each run is recorded step by step, and actions that carry risk wait for a person to approve them.',
    points: [
      'Follow each agent run decision by decision.',
      'Approve or reject actions that need a person.',
      'Answer questions an agent raises when it is unsure.',
      'Choose which tools and permissions agents have.',
    ],
  },
  {
    path: '/forms',
    title: 'Security Intake Forms',
    heading: 'Forms',
    description:
      'Build intake forms that let colleagues report security issues or request actions, and feed the answers into incidents and automation.',
    summary:
      'Forms gives people outside the security team a simple way in. A submitted form can create an incident or start an automated response.',
    points: [
      'Create forms for reports and requests.',
      'Send submissions straight into incidents or automation.',
      'Share a form with a link.',
    ],
  },
  {
    path: '/infrastructure',
    title: 'Security Automation Infrastructure',
    heading: 'Infrastructure',
    description:
      'Manage how data enters and leaves Shuffle Security: ingestion sources, forwarding destinations and the connected tools behind your automation.',
    summary:
      'Infrastructure shows the flow of data through Shuffle Security, from the tools that send incidents in to the tools that receive them, and whether each connection is healthy.',
    points: [
      'Connect sources that send alerts and incidents in.',
      'Forward incidents to ticketing and communication tools.',
      'Check the status of every connected tool.',
    ],
  },
];

const normalizePath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname);

/** The public description for an address, or null when the page stays private. */
export const findProductPage = (pathname: string): ProductPage | null => {
  const path = normalizePath(pathname);
  return PUBLIC_PRODUCT_PAGES.find((page) => page.path === path) ?? null;
};

/** Head tags for a public product page; an unlisted address stays out of search. */
export const productPageMeta = (path: string) => {
  const page = findProductPage(path);
  if (!page) {
    return routeMeta({ title: 'Shuffle Security', description: 'Shuffle Security', url: path, noindex: true });
  }
  return routeMeta({ title: page.title, description: page.description, url: page.path });
};
