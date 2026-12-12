/**
 * Drawers and dialogs from the Shuffle libraries that pages keep closed until
 * someone clicks. Import them from here instead of the library entry: the
 * page then loads without them, and they are fetched in the background once
 * the page is idle (see lazyOnOpen).
 */
import { lazyOnOpen } from './lazyOnOpen';

export const UsecaseDrawer = lazyOnOpen(() => import('./UsecaseDrawer'));
export const AppSearchDrawer = lazyOnOpen(() => import('./AppSearchDrawer'));
export const AppDetailDrawer = lazyOnOpen(() => import('./AppDetailDrawer'));
export const CategoryAutomationsDialog = lazyOnOpen(() => import('./CategoryAutomationsDialog'));
export const WorkflowRunExplorerDrawer = lazyOnOpen(() => import('./WorkflowRunExplorerDrawer'));
export const AgentExecutionDrawer = lazyOnOpen(() => import('./AgentExecutionDrawer'));
