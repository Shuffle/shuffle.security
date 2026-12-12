import { DemoTourDrawer } from './DemoTourDrawer';
import { DemoSpotlight } from './DemoSpotlight';
import { DemoCompletionWatcher } from './DemoCompletionWatcher';
import { DemoResumePill } from './DemoResumePill';

/** The demo tour UI as one unit, so the app shell can load it after the page is idle. */
const DemoTourLayer = () => (
  <>
    <DemoTourDrawer />
    <DemoSpotlight />
    <DemoCompletionWatcher />
    <DemoResumePill />
  </>
);

export default DemoTourLayer;
