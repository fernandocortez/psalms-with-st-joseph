import { PSALM_ORDER, PSALMS } from '../data/psalms';
import { getMessages } from '../i18n';
import type { Locale } from '../types';
import { Layout } from './Layout';

interface HomePageProps {
  locale: Locale;
}

export function HomePage({ locale }: HomePageProps) {
  const msg = getMessages(locale);

  return (
    <Layout title={msg.appTitle} locale={locale} returnTo="/">
      <section>
        <h2>{msg.aboutHeading}</h2>
        <p>{msg.aboutIntro}</p>
        <p>
          <a href="/settings">{msg.aboutConfigureCta}</a>
        </p>
      </section>

      <section>
        <h2>{msg.aboutHowItWorksHeading}</h2>
        <ul>
          {msg.aboutHowItWorksItems.map((item) => (
            <li>{item}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{msg.aboutPsalmsHeading}</h2>
        <ul>
          {PSALM_ORDER.map((num) => {
            const localized = PSALMS[num].content[locale];
            return (
              <li>
                <a href={`/psalms/${num}`}>{localized.title}</a> — {localized.slotLabel}
              </li>
            );
          })}
        </ul>
      </section>
    </Layout>
  );
}
