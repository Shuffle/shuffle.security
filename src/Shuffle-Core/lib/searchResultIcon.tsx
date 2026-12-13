import { Activity, BookOpen, Braces, Compass, Search, Shield, Workflow } from 'lucide-react';
import type { SearchResult } from './searchModel';

/** Shared selector for popup and discovery result indicators. */
export function searchResultIcon(result: SearchResult) {
  const muted = { color: 'hsl(var(--muted-foreground))', flexShrink: 0 };
  const primary = { color: 'hsl(var(--primary))', flexShrink: 0 };
  switch (result.type) {
    case 'nav':
      return result.icon;
    case 'app':
      return result.app.image_url
        ? <img src={result.app.image_url} alt="" width={18} height={18} style={{ objectFit: 'contain', flexShrink: 0 }} />
        : <Braces size={16} style={muted} aria-hidden="true" />;
    case 'org_workflow':
      return <Workflow size={16} style={primary} aria-hidden="true" />;
    case 'public_workflow':
      return <Compass size={16} style={muted} aria-hidden="true" />;
    case 'usecase':
      return <Activity size={16} style={{ ...muted, color: result.isEnabled ? 'hsl(var(--severity-low))' : muted.color }} aria-hidden="true" />;
    case 'doc':
      return <BookOpen size={16} style={muted} aria-hidden="true" />;
    case 'correlation':
      return <Shield size={16} style={primary} aria-hidden="true" />;
    case 'see_all':
      return <Search size={14} style={primary} aria-hidden="true" />;
  }
}