import { PUBLIC_USECASES, usecaseFlowText, usecasePath, type PublicUsecase } from '@/lib/usecaseSeo';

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
