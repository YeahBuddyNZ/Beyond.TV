# Beyond™ TV on Google Play

Everything the Play Console asks for, ready to paste (ADR 0094). The bundle is `BeyondTV.aab`, built by CI on every
run (`./build.sh --play`) and kept at
`https://github.com/YeahBuddyNZ/Beyond.TV/releases/download/tv/BeyondTV.aab`.

Graphics are in [`graphics/`](graphics) (`python3 tools/make_art.py --play` draws them) and TV screenshots in
[`screenshots/`](screenshots) (1920 x 1080, made-up family names only).

## Store listing

**App name** (30 of 30 characters)

> Beyond™ TV: Family Home Screen

**Short description** (78 of 80)

> One calm home screen for the whole whānau: your apps, Live TV, games and more.

**Full description**

> Beyond™ TV is a free home screen for Google TV and Android TV, made in Aotearoa New Zealand by Beyond™. It puts your
> streaming apps in one tidy App Dock, keeps the ads off your home screen, and gives the whole family something good
> to do with the TV.
>
> WHO'S WATCHING
> Everyone gets their own home screen with their name, colour and favourite apps. Kids' profiles only show apps for
> their age, with a grown-up PIN in front of Settings.
>
> YOUR APPS, ONE PLACE
> Netflix, YouTube, Prime Video, Disney+, TVNZ+, ThreeNow, Neon and the rest in one App Dock, in the order you like.
> Keep watching takes you back to what you opened last.
>
> LIVE TV
> Free channels in one guide: your aerial, Freeview and free news from around the world, opened in their own apps.
>
> GAMES FOR THE FAMILY, WITH THE REMOTE
> Karaoke, quiz night, party mode, board and card games against friendly robots, Learn chess with a coach, the tidy-up
> race, Remote Control Land and more. Every game starts from the TV with the remote. Kea the coach shows you how to
> play the first time.
>
> CALM EXTRAS
> A te reo Māori word of the day, tonight's sky for where you live, the weather, a bedtime wind-down with a sleep
> timer, a light show that moves with the music, and an Art mode screensaver of famous paintings.
>
> ASK BEYOND
> Link Beyond™ Family and ask the TV what to watch tonight. Kids get answers for their age, checked before and after.
> Report this answer is under every answer.
>
> BEYOND™ FAMILY
> Link the free Beyond™ Family app and your phone becomes a remote, family messages pop up on the TV, and the family
> wall, jobs and screen time limits come with it.
>
> HOW THE SWITCH WORKS
> To become the TV's home screen, Beyond™ TV uses the TV's own developer connection (USB debugging, turned on in the
> TV's Developer options), so it asks you to allow it once. It then turns off a short list of the TV's promo apps
> (never uninstalls them) and sets itself as the home screen. Home Screen > Original puts everything back the way it
> was, any time. Nothing is rooted and your picture, sound, network and account settings are never touched.
>
> PRIVACY
> No ads and no accounts. Once a day the TV can send Beyond™ a made-up id, its city to about 10 km, its make and
> model, versions and error messages so we can fix problems. Never what anybody watches. Settings > Help fix problems
> turns it off and asks us to delete it. Full policy: gobeyond.nz/tv/privacy
>
> Beyond™ TV is free for homes, always, and open source (GPL-3.0).

**App category:** Lifestyle (Play has no Launcher category; Productivity or Entertainment would also fit).
**Tags:** Home screen, Family, Parenting.
**Contact email:** hello@gobeyond.co.nz (the address on gobeyond.nz). **Website:** https://gobeyond.nz/tv
**Privacy policy:** https://gobeyond.nz/tv/privacy

**Graphics**

| Asset | File | Play's spec |
| --- | --- | --- |
| App icon | `graphics/icon-512.png` | 512 x 512 PNG, full bleed (Play rounds the corners) |
| Feature graphic | `graphics/feature-graphic-1024x500.png` | 1024 x 500, needed for TV |
| Android TV banner | `graphics/tv-banner-1280x720.png` | 1280 x 720, needed for the TV form factor |
| TV screenshots | `screenshots/*.jpg` (8) | 16:9, at least one, up to eight |

Play also asks for at least two phone screenshots on the main listing. Beyond™ TV doesn't run on phones, so under
*Advanced settings › Form factors* add Android TV and use the TV screenshots there. If the main listing still wants
phone screenshots, the same TV screenshots are accepted (16:9 is within Play's 2:1 limit).

## App content answers

**Privacy policy:** https://gobeyond.nz/tv/privacy

**Ads:** No, the app has no ads.

**App access:** All functionality is available without special access. Notes for the reviewer:

> No sign-in. Open Beyond TV from the apps row: the first screen is Getting started (three questions), then the
> home screen. Everything on the home screen, Games, Live TV and Settings works with the remote straight away.
> Becoming the TV's home screen (Home Screen > Beyond TV) needs USB debugging on in the TV's Developer options, because
> the app uses the TV's own developer connection on 127.0.0.1 to set itself as home and turn off a few promo apps
> (pm disable-user, never uninstall). The TV asks the user to allow it. Home Screen > Original reverses every change.
> Ask Beyond, family messages and the phone remote need a household in the free Beyond Family app; they are optional.

**Content rating (IARC questionnaire):** category *All other app types*.
- Violence, fear, sexuality, language, drugs, gambling: none. (The arcade games are cartoon cars and boats, no harm to
  characters.)
- Do users interact or exchange content? **Yes**: family messages and notes from the household's Beyond™ Family app,
  only between people in the same household. No chat with strangers.
- Shares the user's location with other users: No.
- Digital purchases: No.
- Unrestricted web browsing: No.
- Generative AI: Yes, Ask Beyond (answers by Claude, checked for kids, Report this answer in the app).
Expected rating: Everyone / PEGI 3, with "Users Interact".

**Target audience and content:** recommended **18 and over**. Beyond™ TV is set up and controlled by a grown-up as the
TV's home screen; kids use it through profiles a grown-up makes, behind a grown-up PIN. Choosing an under-13 age group
brings in the Families policy and its extra review. If Google says the listing appeals to children, answer that the
app is a home screen for the household, set up by parents.

**News app:** No. **Government app:** No. **Financial features:** None. **Health:** None.

**Foreground service permissions** (Android 14, App content › Foreground service permissions):
- *Remote messaging* (`FamilyService`): "While the TV is linked to the family's Beyond Family app, the service waits
  for the phone remote's key presses and the family's messages, so a message like 'Dinner in 5 minutes' shows over
  whatever is on. It runs only while the TV is linked and stops when it is unlinked." Video: the phone remote moving
  the TV's focus and a message appearing over YouTube.
- *Special use* (`ScreenTimeService`): "Parental controls. While a kid with a daily limit set by a grown-up is
  watching another app, it counts their minutes and shows the time-up card when the limit is reached. It runs only
  then." Video: a kid profile with a 1 minute limit, opening YouTube, the time-up card.
- *Special use* (`SettingsGuard`, ADR 0098): "Parental controls. Once a grown-up sets a PIN, it notices when the TV's
  settings or its original home screen come up and asks for the PIN over them, so kids can't change settings or leave
  the family home screen. It runs only while a PIN is set and Beyond TV is the home screen." Video: the remote's
  Settings button on the Family profile, the PIN over the TV's settings, Back going home.

**Data safety:**

Does the app collect or share user data? **Yes, collected. Not shared.** (Claude by Anthropic answers Ask Beyond as
our service provider, which Play doesn't count as sharing.) All data is encrypted in transit. People can ask for it to
be deleted (Settings › Help fix problems off, or email).

| Data type | Collected | Why | Optional |
| --- | --- | --- | --- |
| Location › Approximate location | Yes (city to about 10 km, daily check-in) | Analytics | Yes, Help fix problems |
| Personal info › Name | Yes (first names, only with Beyond™ Family linked: notes, stickies, a kid's question) | App functionality | Yes |
| Messages › Other in-app messages | Yes (Talk to Beyond, Report this answer, notes to the family) | Developer communications, App functionality | Yes |
| App activity › Other user-generated content | Yes (questions asked with Ask Beyond) | App functionality | Yes |
| App info and performance › Crash logs | Yes | Analytics | Yes |
| App info and performance › Diagnostics | Yes (error messages, the app's own log, Why is it slow? numbers) | Analytics | Yes |
| Device or other IDs | Yes (a made-up id made on the TV, not the TV's own ids) | Analytics | Yes |

Not collected: precise location, contacts, photos and videos (family photos go phone to TV on the home Wi-Fi and stay
on the TV), audio and camera (the light show measures on the TV, nothing is kept or sent), what anybody watches, web
history, financial info, health info.

## Things that could hold up review

1. **The switch uses ADB.** The most likely question. The description, the reviewer notes and the in-app wording all
   say what it does and that Original undoes it. Apps like this (launchers and remappers that use ADB on 127.0.0.1)
   are on Play, but a reviewer may still ask; answer with the reviewer notes above.
2. **Turning off promo apps.** Play's Device and Network Abuse policy bans interfering with other apps without
   consent. The switch is the person's choice, says what it will do first, disables rather than uninstalls, and
   Original turns them back on.
3. **Draw over other apps.** Family messages and the screen time card show over other apps (`SYSTEM_ALERT_WINDOW`,
   granted through ADB). Say it's for messages from the family and screen time limits.
4. **Usage access.** The settings lock (ADR 0098) reads which app just came to the front (`PACKAGE_USAGE_STATS`,
   granted through ADB) and nothing else; nothing leaves the TV. Say it's for parental controls: the grown-up PIN over
   the TV's settings.
5. **Foreground service videos.** Play rejects a foreground service declaration without a working video link.
6. **New personal developer accounts** (made after 13/11/2023) must run a closed test with at least 12 testers for 14
   days before they can publish to production. An organisation account doesn't.
7. **TV review is separate.** The Android TV form factor gets its own quality review (D-pad works everywhere, banner,
   landscape, no touchscreen needed). Beyond™ TV already meets these.
