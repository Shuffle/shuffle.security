// The doc group list lives in Shuffle-Core so every host shows the same grouping.
// Import the plain module directly, not the library entry, so this stays light.
export {
  DOC_GROUPS,
  DOC_LABEL_OVERRIDES,
  getDocGroup,
  getDocDisplayLabel,
} from '@/Shuffle-Core/views/docs/docGroups';
export type { DocGroupDefinition, DocGroupId } from '@/Shuffle-Core/views/docs/docGroups';
