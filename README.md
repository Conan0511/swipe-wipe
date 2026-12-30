# Swipe Wipe

A fast, private, on-device photo cleaner built for iPhone (and Android) with **Expo + React Native**.

- **Swipe Left** → Stage photo or video in your **Trash Queue** (no popup interrupting every swipe).
- **Swipe Right** → Mark as **Kept** (saved locally so already-reviewed items won't show up again).
- **Undo** → Instantly bring back the last card if you swiped by mistake.
- **Batch Delete with iOS Safety Net** → Review your Trash Queue in a grid, tap any photo to keep it instead, then delete the whole batch in **one single iOS confirmation dialog**. Deleted items move to Apple Photos' **Recently Deleted** album for 30 days.
- **Smart Filters** → Clean **All Media**, **Photos**, **Screenshots**, or **Videos** (with inline video playback & favorite heart toggle).

---

## Run on Your iPhone 11 (No Mac Required)

1. Install **Expo Go** from the official Apple App Store on your iPhone 11.
2. Make sure your Linux PC and iPhone 11 are connected to the **same Wi-Fi network**.
3. Start the dev server on Linux:

```bash
npm install
npx expo start --go
```

*(If your Wi-Fi blocks local connections, use `npx expo start --go --tunnel`.)*

4. Open your iPhone's **Camera** app and scan the QR code shown in the terminal to launch **Swipe Wipe** in Expo Go.

---

## Install as a Standalone App on iPhone 11 (No Mac Required)

This repository includes a GitHub Actions workflow ([`.github/workflows/build-ios-ipa.yml`](.github/workflows/build-ios-ipa.yml)) that compiles a standalone, offline **`SwipeWipe.ipa`** for free using GitHub's macOS runner:

1. Push to `main` (or trigger **Build Standalone iOS IPA** in the GitHub **Actions** tab).
2. Download **`SwipeWipe.ipa`** from the **Releases** page (`latest-ios`) or the Actions workflow artifact.
3. Install **SideStore** on your iPhone 11 (one-time USB setup from Linux — a spare free Apple ID is recommended for signing).
4. Open **`SwipeWipe.ipa`** inside SideStore on your iPhone to install **Swipe Wipe** onto your Home Screen.

---

## Privacy & Security

- **100% on-device:** No backend, no cloud uploads, no analytics.
- **Standard iOS permissions:** Uses Apple's native PhotoKit via `expo-media-library` (works with full or limited photo access).
- **Recoverable deletes:** iOS always asks for explicit permission and keeps deleted items in *Recently Deleted* for 30 days.

## Tech Stack

- Expo SDK 58 + Expo Router (`src/app/`)
- `expo-media-library` (SDK 58 class-based `Query` & `Asset` API)
- `expo-image` & `expo-video`
- `react-native-gesture-handler` + `react-native-reanimated` + `react-native-worklets`
- `expo-haptics` & `@react-native-async-storage/async-storage`
