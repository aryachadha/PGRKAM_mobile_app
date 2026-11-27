# GeoCareer AR – Setup & Installation Guide

## Prerequisites

- **Node.js:** v20+ recommended (verified with Node v26.7.0 / npm 11.19.0)
- **Expo Go:** Installed on physical Android or iOS device (matching Expo SDK 58)
- **Git**

## 1. Environment Setup

```bash
cp .env.example .env
```

Populate `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env` when connecting to Supabase (required from Phase 2 onward; Phase 1 boots cleanly with safe offline/unconfigured guards).

## 2. Install Dependencies

```bash
npm install
```

## 3. Run the Mobile App

```bash
# Start Expo development server (scan QR code in Expo Go)
npx expo start

# Clear Metro bundler cache if needed
npx expo start -c
```

## 4. Run Tests & Code Quality Checks

```bash
# Unit & Component tests
npm test

# Linting
npm run lint

# Formatting check
npm run format:check
```
