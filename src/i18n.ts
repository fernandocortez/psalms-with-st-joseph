export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];

export const PAGE_KEYS = ["psalm", "prayer"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
export const PAGE_PATHS: Record<PageKey, string> = { psalm: "/psalm", prayer: "/prayer" };

type Dict = Record<string, string>;

const en: Dict = {
  appName: "Psalms with St Joseph",
  tagline: "A gentle daily reminder to pray.",
  reminders: "Reminders",
  remindersHelp: "Set up to four reminders. Each one is sent every day at the time you choose.",
  reminder: "Reminder",
  enabled: "Send this reminder",
  time: "Time",
  opens: "Opens",
  saved: "Saved",
  notifications: "Notifications on this device",
  pushOn: "Turn on notifications",
  pushOff: "Turn off notifications",
  pushMsgOn: "Notifications are on for this device.",
  pushMsgOff: "Notifications are off for this device.",
  pushMsgDenied: "Permission was denied. Allow notifications in your browser or phone settings.",
  pushMsgUnsupported: "This browser does not support push notifications.",
  pushMsgIos: "On iPhone, first tap Share and choose Add to Home Screen, then open the app from your Home Screen.",
  pushMsgError: "Something went wrong. Please try again.",
  sendTest: "Send a test notification",
  testSent: "Test sent.",
  testNone: "Turn on notifications first.",
  tz: "Time zone",
  language: "Language",
  theme: "Theme",
  themeAuto: "Auto",
  themeLight: "Light",
  themeDark: "Dark",
  pagePsalm: "Psalm of the day",
  pagePrayer: "Prayer to St Joseph",
  back: "Back",
  psalmTitle: "Psalm of the day",
  psalmBody: "Psalm text will appear here.",
  prayerTitle: "Prayer to St Joseph",
  prayerBody: "Prayer text will appear here.",
  notifTitle: "Psalms with St Joseph",
  notifPsalm: "Take a moment to pray today's psalm.",
  notifPrayer: "Take a moment to pray with St Joseph.",
};

const es: Dict = {
  appName: "Salmos con San José",
  tagline: "Un recordatorio diario y sereno para orar.",
  reminders: "Recordatorios",
  remindersHelp: "Configura hasta cuatro recordatorios. Cada uno se envía todos los días a la hora que elijas.",
  reminder: "Recordatorio",
  enabled: "Enviar este recordatorio",
  time: "Hora",
  opens: "Abre",
  saved: "Guardado",
  notifications: "Notificaciones en este dispositivo",
  pushOn: "Activar notificaciones",
  pushOff: "Desactivar notificaciones",
  pushMsgOn: "Las notificaciones están activadas en este dispositivo.",
  pushMsgOff: "Las notificaciones están desactivadas en este dispositivo.",
  pushMsgDenied: "Se denegó el permiso. Permite las notificaciones en la configuración del navegador o del teléfono.",
  pushMsgUnsupported: "Este navegador no admite notificaciones push.",
  pushMsgIos: "En iPhone, primero toca Compartir y elige Añadir a pantalla de inicio; luego abre la app desde tu pantalla de inicio.",
  pushMsgError: "Algo salió mal. Inténtalo de nuevo.",
  sendTest: "Enviar una notificación de prueba",
  testSent: "Prueba enviada.",
  testNone: "Primero activa las notificaciones.",
  tz: "Zona horaria",
  language: "Idioma",
  theme: "Tema",
  themeAuto: "Automático",
  themeLight: "Claro",
  themeDark: "Oscuro",
  pagePsalm: "Salmo del día",
  pagePrayer: "Oración a San José",
  back: "Volver",
  psalmTitle: "Salmo del día",
  psalmBody: "El texto del salmo aparecerá aquí.",
  prayerTitle: "Oración a San José",
  prayerBody: "El texto de la oración aparecerá aquí.",
  notifTitle: "Salmos con San José",
  notifPsalm: "Tómate un momento para orar el salmo de hoy.",
  notifPrayer: "Tómate un momento para orar con San José.",
};

const dicts: Record<Lang, Dict> = { en, es };

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

export function makeT(lang: Lang) {
  return (key: string): string => dicts[lang][key] ?? dicts.en[key] ?? key;
}

export function pickLang(cookie: string | undefined, acceptLanguage: string | undefined): Lang {
  if (isLang(cookie)) return cookie;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return "en";
}
