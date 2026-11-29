# GeoCareer AR – Final Presentation & Demo Playbook

## 1. Elevator Pitch
**GeoCareer AR** is a Punjab Ghar Ghar Rozgar and Karobar Mission (PGRKAM) location-aware employment discovery and recruitment platform built in **React Native (Expo SDK 58 / JavaScript)**, **Supabase PostgreSQL + RLS + Realtime**, and **Python FastAPI + Scikit-learn**. It bridges Punjab job seekers, local employers, skill training centers, foreign counselling hubs, and PGRKAM administrators through live map + camera AR discovery, real-time messaging, explainable ML recommendations, and offline resilience.

---

## 2. Live Expo Go Demo Flow (5 Minutes)

1. **Onboarding & Role Shell (Criterion 1 & 2)**
   - Launch on Android/iOS Expo Go; demonstrate the 3-slide carousel, Light/Dark theme switch (`ThemeProvider`), and role-aware Expo Router navigation (`Candidate`, `Employer`, `Admin`).
2. **Auth, Camera/Gallery Profile Media & Persistence (Criterion 2, 3, 5)**
   - Show Zod validation on Auth/Profile forms, camera/gallery permission handling with `Linking.openSettings()`, and the explicit **Local Preview (Unsaved)** vs **Cloud Persisted** badge.
3. **Geospatial Discovery, Map & Augmented Reality (Criterion 1, 3, 5)**
   - Switch between `FlatList` opportunities and interactive Punjab `MapView` (`LocationSelectorSheet`, GPS + city fallback).
   - Open the **AR Camera** tab: grant Camera + Location permissions, pan the phone horizontally to see compass-driven bearing projection (`ARJobMarker`), tap a marker for quick match & apply, and show background pause via `AppState`.
4. **Application Lifecycle & Real-Time Chat (Criterion 4)**
   - Submit an application (draft saved in `AsyncStorage`, duplicate-guarded in `expo-sqlite`, visible `submitting -> submitted / failed` retry).
   - Open `ChatScreen` (`/chat/[peerId]`): show `KeyboardAvoidingView` keeping input bar pinned above keyboard, aligned wrapping bubbles, and `sending -> sent -> delivered / failed` Tap to Retry over Supabase Realtime.
5. **Notifications, ML Service & Analytics (Criterion 3 & 6)**
   - Open `NotificationCenterModal`: check nearby alerts, test active-screen suppression, quiet hours, and deep-link tap navigation (`useNotificationSetup`).
   - Show `JobDetailsScreen` explainable score factors + `EmployerAnalyticsScreen` Funnel, Skill Demand vs Supply, Punjab Regional Trends, and Scikit-learn evaluation (`Precision@K`, `NDCG@K`, `F1`, `ROC-AUC`).
6. **PGRKAM Admin Governance (Criterion 2 & 3)**
   - Switch to `(admin)`: approve/reject an organization in **Verify**, suspend/reactivate or publish a PGRKAM Skill/Counselling announcement in **Moderate**, and review statewide district analytics in **Analytics**.

---

## 3. Pre-Demo Quality & Security Checklist

- [x] Zero TypeScript files in app/test/gateway JS source (strictly JavaScript-only)
- [x] Zero secret keys (`SUPABASE_SERVICE_ROLE_KEY`) or web DOM APIs (`document.querySelector`) in mobile client
- [x] RLS enabled on all 21 Supabase tables (`0004_rls_policies.sql`, `0006`, `0007`)
- [x] Privacy-safe candidate matching hides exact GPS, email, and phone
- [x] All unit, component, integration, ML Python `pytest`, Node gateway, ESLint, Prettier, and Android Expo bundle checks green
