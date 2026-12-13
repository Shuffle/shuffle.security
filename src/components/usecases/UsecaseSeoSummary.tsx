import {
  PUBLIC_USECASES,
  SUPPORT_EMAIL,
  SUPPORT_TEXT,
  SUPPORT_URL,
  USECASE_SETUP_TEXT,
  usecaseFlowText,
  usecasePath,
  type PublicUsecase,
} from '@/lib/usecaseSeo';

/**
 * Server-rendered text for one usecase. The usecase itself opens in a panel
 * that only exists in the browser, so without this the first response holds
 * the usecase list and nothing about the usecase the address names. It repeats
 * what the panel shows and stays out of the visual layout.
 */
export const UsecaseSeoSummary = ({ usecase }: { usecase: PublicUsecase }) => (
  <article className="sr-only" data-testid="usecase-seo-summary">
    <h1>{usecase.label}</h1>
    <p>
      Step {usecase.step}: {usecase.phaseLabel}. Data flow: {usecaseFlowText(usecase)}.
    </p>
    <p>{usecase.description}</p>
    <h2>How an AI agent handles {usecase.label}</h2>
    <p>{usecase.agenticDescription}</p>
    {usecase.phaseSummary && (
      <>
        <h2>Where it fits</h2>
        <p>
          {usecase.label} belongs to step {usecase.step} of 3, {usecase.phaseLabel}: {usecase.phaseSummary}
        </p>
      </>
    )}
    {usecase.tools.length > 0 && (
      <>
        <h2>Tools it connects</h2>
        <dl>
          {usecase.tools.map((group) => (
            <div key={`${group.role}-${group.label}`}>
              <dt>
                {group.role === 'source' ? 'Source' : 'Destination'}: {group.label}
              </dt>
              <dd>
                {group.description} Examples: {group.examples.join(', ')}.
              </dd>
            </div>
          ))}
        </dl>
        <p>
          Browse every supported integration in the <a href="/apps">app catalog</a>.
        </p>
      </>
    )}
    <h2>One-click setup</h2>
    <p>{USECASE_SETUP_TEXT}</p>
    <h2>Human support</h2>
    <p>
      {SUPPORT_TEXT} Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or use the{' '}
      <a href={SUPPORT_URL}>contact page</a>.
    </p>
    {usecase.tags.length > 0 && <p>Tags: {usecase.tags.join(', ')}</p>}
    <nav aria-label="More usecases">
      <ul>
        {PUBLIC_USECASES.filter((other) => other.id !== usecase.id).map((other) => (
          <li key={other.id}>
            <a href={usecasePath(other)}>{other.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  </article>
);
