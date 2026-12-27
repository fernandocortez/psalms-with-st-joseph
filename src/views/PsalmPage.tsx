import { PSALM_ORDER, PSALMS } from '../data/psalms';
import { getMessages } from '../i18n';
import type { Locale, PsalmNumber } from '../types';
import { Layout } from './Layout';

interface PsalmPageProps {
  psalmNumber: PsalmNumber;
  locale: Locale;
}

export function PsalmPage({ psalmNumber, locale }: PsalmPageProps) {
  const psalm = PSALMS[psalmNumber];
  const localized = psalm.content[locale];
  const msg = getMessages(locale);

  return (
    <Layout
      title={`${localized.title} — ${msg.appTitle}`}
      locale={locale}
      returnTo={`/psalms/${psalmNumber}`}
    >
      <p>
        <a href="/">&larr; {msg.backToHome}</a>
      </p>

      <article>
        <p>{localized.slotLabel}</p>
        <h2>{localized.title}</h2>

        {localized.verses.map((verse) => (
          <p>
            <sup>{verse.number}</sup>{' '}
            {verse.lines.map((line, index) => (
              <>
                {line}
                {index < verse.lines.length - 1 ? <br /> : null}
              </>
            ))}
          </p>
        ))}

        {localized.sourceUrl ? (
          <p>
            <a href={localized.sourceUrl} target="_blank" rel="noopener noreferrer">
              {localized.sourceUrl}
            </a>
          </p>
        ) : null}
      </article>

      <hr />
      <nav aria-label={msg.allPsalmsNav}>
        <ul>
          {PSALM_ORDER.map((num) => (
            <li>
              {num === psalmNumber ? (
                <strong>{PSALMS[num].content[locale].title}</strong>
              ) : (
                <a href={`/psalms/${num}`}>{PSALMS[num].content[locale].title}</a>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </Layout>
  );
}
