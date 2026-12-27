import type { Child } from 'hono/jsx';
import { getMessages } from '../i18n';
import type { Locale } from '../types';

interface LayoutProps {
  title: string;
  locale: Locale;
  returnTo: string;
  children: Child;
}

export function Layout({ title, locale, returnTo, children }: LayoutProps) {
  const msg = getMessages(locale);

  return (
    <html lang={locale}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content={msg.appTitle} />
        <script src="/htmx.min.js" defer></script>
      </head>
      <body>
        <header>
          <h1>
            <a href="/">{msg.appTitle}</a>
          </h1>
          <p>{msg.appSubtitle}</p>
          <nav aria-label="Main">
            <a href="/">{msg.navHome}</a> |{' '}
            <a href="/settings">{msg.navSettings}</a>
          </nav>
          <nav aria-label={msg.languageLabel}>
            <form method="post" action="/api/device/locale">
              <input type="hidden" name="returnTo" value={returnTo} />
              <button type="submit" name="locale" value="en" disabled={locale === 'en'}>
                English
              </button>{' '}
              <button type="submit" name="locale" value="es" disabled={locale === 'es'}>
                Español
              </button>
            </form>
          </nav>
          <hr />
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
