/** Window event that opens the search dialog. Kept apart from the dialog so dispatching it does not load the dialog. */
export const SEARCH_OPEN_EVENT = 'search:open';

export interface SearchOpenDetail {
  /** Optional initial search text supplied by the caller. */
  query?: string;
}
