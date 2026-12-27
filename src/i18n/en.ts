export const en = {
  appTitle: 'Following in the Footsteps of St. Joseph',
  appSubtitle: 'Psalms to Guide the Day',
  navHome: 'Home',
  navSettings: 'Settings',
  aboutHeading: 'About This Devotion',
  aboutIntro:
    'Receive gentle daily reminders to pray four Psalms throughout the day, following in the footsteps of St. Joseph.',
  aboutHowItWorksHeading: 'How It Works',
  aboutHowItWorksItems: [
    'Four daily Psalms guide your day: morning (9:00 AM), noon (12:00 PM), afternoon (3:00 PM), and night (9:00 PM).',
    'Customize the exact time for each Psalm or disable any reminder individually.',
    'All notification settings are stored per device — no account or sign-in required.',
  ],
  aboutPsalmsHeading: 'The Four Psalms',
  aboutConfigureCta: 'Configure Notification Settings',
  settingsPageTitle: 'Notification Settings',
  languageLabel: 'Language',
  notificationsHeading: 'Device Notifications',
  notificationsDescription:
    'Settings are saved on this device only — no account required.',
  notificationsStatusChecking: 'Checking notification status...',
  notificationsUnsupported:
    'Push notifications are not supported in this browser.',
  notificationsIosInstallHeading: 'Install on iPhone / iPad to enable notifications',
  notificationsIosInstallSteps: [
    'Tap the Share button in Safari.',
    'Select "Add to Home Screen".',
    'Open the app from your Home Screen and tap "Enable Notifications".',
  ],
  notificationsBlocked:
    'Notifications are blocked in your browser settings. Please allow notifications for this site to receive daily Psalms.',
  notificationsDisabled: 'Notifications are not enabled on this device yet.',
  notificationsEnabled: 'Notifications are enabled on this device.',
  enableNotificationsButton: 'Enable Notifications',
  disableNotificationsButton: 'Disable Notifications',
  sendTestButton: 'Send Test Notification',
  testNotificationTitle: 'Test Notification — Psalms with St. Joseph',
  testNotificationBody: 'Notifications are working on this device.',
  testSentSuccess: 'Test notification sent.',
  testSentError: 'Could not send test notification.',
  schedulesHeading: 'Daily Psalm Reminders',
  enableCheckboxLabel: 'Enabled',
  timeInputLabel: 'Time',
  readPsalmLink: 'Read Psalm',
  savedStatus: 'Saved',
  disabledStatus: 'Disabled',
  timezoneLabel: 'Timezone',
  timezoneUpdateButton: 'Update Timezone',
  backToHome: 'Back to Home',
  allPsalmsNav: 'Psalms',
  psalmNotFound: 'Psalm not found.',
  invalidInput: 'Invalid input.',
} as const;

export type Messages = {
  [K in keyof typeof en]: (typeof en)[K] extends readonly string[] ? readonly string[] : string;
};
