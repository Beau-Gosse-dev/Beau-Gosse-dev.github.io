# AlarmGuard 1.1

A personal Android alarm for YoLink leak alerts and the universal urgent notification phrase. [Download the signed APK](https://beau-gosse-dev.github.io/downloads/AlarmGuard.apk). Android 8.0 or newer is required. The app targets Android 16.

[Project page](https://beau-gosse-dev.github.io/projects/alarmguard/) · [APK checksum](../../downloads/AlarmGuard.sha256)

## Install on your phone

1. Transfer **AlarmGuard.apk** to your phone, for example by USB to Downloads. Open the file in Files. If prompted, allow this file manager to install unknown apps, install AlarmGuard, then turn that option off again.
2. In YoLink, check that each leak sensor's **Alarm Strategy** includes **Send App Notification** for your account. Leave email and SMS enabled as backups. Check that Android allows YoLink notifications. The default rule reads only the YoLink app's push notifications.
3. Open AlarmGuard. Under **Overnight setup**, tap **Notification access** and enable AlarmGuard. This is a powerful Android permission that exposes notifications from other apps. Review the source before granting if you have concerns. If Android blocks the toggle, follow [Google's restricted settings guidance](https://support.google.com/android/answer/12623953?hl=en) for an app you trust. On many phones you can open Settings → Apps → AlarmGuard → ⋮ → Allow restricted settings, then return to Notification access.
4. Allow **Alarm notifications** and, where shown, **Full-screen alarm**. Leave the alarm notification channel at high priority. AlarmGuard plays its own tone on the alarm stream. The channel provides the alarm screen and Dismiss control.
5. Raise **Alarm volume** to a comfortable, audible level. Under [Android Modes](https://support.google.com/android/answer/9069335?hl=en), allow **Alarms** in both Bedtime and Do Not Disturb. Allow AlarmGuard in both modes for visual controls. If Sleep mode separately lowers alarm volume, change that setting. You can leave ordinary texts and email silenced.
6. Keep Android from putting YoLink and AlarmGuard into deep sleep if delivery is delayed. Do not force-stop either app. Unlock your phone after restarting it.

## Test before relying on it

- Enable your actual overnight modes. Put the phone where it normally charges. Tap **Test alarm in 10 seconds** and lock the phone. The test stops after a minute or when you tap **Dismiss alarm**. Test at a reasonable volume away from your ears. If the screen stays dark, check full-screen access and use the alarm notification or open AlarmGuard to dismiss.
- Test the complete path separately. Background YoLink and lock the phone. If a valve or siren is paired, plan for it to activate. For the [YoLink Water Leak Sensor 1](https://shop.yosmart.com/blogs/manuals/ys7903-manual), bridge a pair of contacts with a damp paper towel. Confirm the alarm sounds promptly, dismiss it, dry the sensor and confirm the return to normal does not ring. Check each location.
- If a YoLink notification arrives silently, check **Last notification** in AlarmGuard before another event replaces it. If it says **No match**, edit the YoLink rule and repeat the wet and dry tests. Include a phrase specific to the leak event. Check that the name of your sensor doesn't contain an exception. If there's no preview, confirm YoLink actually posted an Android notification and the listener shows **Connected**.
- Retest after phone or YoLink updates. The word **Listening** confirms local configuration, not delivery through the hub. A network outage, delayed push, a muted alarm stream, power management, a changed message or a blocked notification can prevent an alarm. Keep other alert methods enabled. Consider a directly paired local siren for independent protection.

## Rules and privacy

**Universal urgent alerts:** Enabled by default in 1.1. Any notification containing the case-insensitive phrase `CHATGPT URGENT ALERT` rings, including grouped notifications. App-specific rules are retained, including YoLink. The universal switch can be turned off independently. Only matching lines are kept in memory for the preview, no unrelated app notification text is persisted or transmitted. Alert senders should include distinct incident details in the subject (e.g. event and time) so grouped notification updates are not mistaken for old alerts.

The default rule targets com.yosmart.yolink. Triggers match any listed substring in the title or message. Exceptions match whole words or phrases and win. Case and punctuation are ignored. Identical updates to the same notification are filtered for 15 seconds. Group summaries are skipped for app-specific rules, but the universal urgent phrase is checked in summary lines and ordinary notifications. Recent duplicate universal alerts from a summary and its children are suppressed. The default English phrases are starting points. Use **Add app rule** to opt in another app, for example Messages with a distinctive leak phrase. Any matching text from that app can ring, regardless of sender.

The default two-tone alarm loops until dismissed. A system alarm sound can be selected. Android may prevent persistent playback or full-screen display. Volume, DND filters and original notifications are left alone. The app uses no internet, accessibility, account or SMS permission. With universal alerts enabled, notification text is checked locally for the phrase regardless of source. For app-specific rules, the listener checks the sender package. A preview of the most recent matching universal or monitored-app notification stays in process memory until cleared or replaced. Unrelated content is not retained. App names and times for the last 20 alarms, rule settings and tone preferences stay on this phone. Cloud backup is disabled.

## Build and update

Open PowerShell 7 in the project folder and run **.\build.ps1**. It runs the phrase tests, compiles Java and resources, builds DEX, aligns the APK, signs it and verifies the signature. No Android Studio or third-party library is needed. For a fresh checkout on Windows, point JAVA_HOME at JDK 17 and ANDROID_HOME at an SDK containing platforms;android-36 and build-tools;36.0.0. Use PowerShell 7.2 or later.

For updates retain the package name and signing key, increment versionCode in the manifest, then rebuild and install over the previous copy. The signing key is in %LOCALAPPDATA%\AlarmGuardSigning\alarmguard.p12. Its password is in password.dpapi, protected for the current Windows account on this PC. Keep both private. For migration, export the password securely from this account before losing access. A new key cannot update the installed app. If you build from source, your copy is signed with your own key. It cannot be installed over the published APK unless signed with the same key.

The separate tests/fixture sources are an emulator-only notification sender and are never packaged into AlarmGuard. To reproduce a live test, use another installed app and add a temporary rule for "leak" with exception "restored". Send a notification with "Water leak restored", then a separate "Laundry leak detected" with the screen off and alarms allowed through DND. Confirm only the latter rings, then remove the temporary rule.
