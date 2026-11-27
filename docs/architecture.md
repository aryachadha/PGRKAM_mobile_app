# GeoCareer AR – System Architecture

> **Program Alignment:** Punjab Ghar Ghar Rozgar and Karobar Mission (PGRKAM)  
> **Platform:** React Native (Expo SDK 58 / Expo Go) + JavaScript + Supabase + FastAPI ML Service

---

## 1. Architectural Principles

GeoCareer AR follows a **modular, feature-oriented, layered architecture** designed for production maintainability, offline resilience, strict security, and full compatibility with Expo Go during development:

1. **JavaScript-Only Mobile Codebase:** Strict `.js` / `.jsx` modules with Zod runtime validation and JSDoc annotations where helpful.
2. **Strict Separation of Concerns:**
   - **Presentation (`src/app/`, `src/components/`)**: Expo Router screens and pure reusable UI primitives.
   - **Domain Features (`src/features/`)**: Feature-specific logic, forms, schemas, and containers (`auth`, `candidate`, `employer`, `admin`, `jobs`, `ar`, `maps`, `notifications`, `recommendations`).
   - **State Layers (`src/store/`, `src/services/`)**:
     - *UI & Persisted App Preferences* -> Zustand (`themeStore`, `onboardingStore`, `session/UI state`) backed by `AsyncStorage` / `SecureStore`.
     - *Server State & Caching* -> TanStack Query (`queryClient`) synchronized with Supabase.
     - *Offline Relational Cache* -> `expo-sqlite` (Phase 3/4/7).
3. **Backend-as-Primary-Platform:** Supabase (PostgreSQL + PostGIS/indexed geospatial coordinates, Auth, Realtime, Storage, RLS) serves as the primary data and auth layer, avoiding redundant CRUD duplication.
4. **Independent ML Microservice:** A standalone Python FastAPI service handles recommendation model training, evaluation, and weighted/ML ranking, while the mobile app retains a deterministic baseline fallback so core discovery never blocks on an external AI endpoint.

---

## 2. High-Level System Diagram

```mermaid
flowchart TB
    subgraph Mobile["Mobile Client (Expo Go / React Native JS)"]
        UI["Expo Router & Design System (src/app, src/components)"]
        Store["Zustand (UI & Theme) + SecureStore (Tokens)"]
        Query["TanStack Query (Server Cache & Sync)"]
        LocalDB["expo-sqlite (Offline Cache)"]
        Native["Native APIs: GPS, Camera, Compass, Haptics, Notifications"]
    end

    subgraph Supabase["Supabase Platform (Primary Backend)"]
        Auth["Supabase Auth (JWT + Email Verification)"]
        DB["PostgreSQL + RLS + Geospatial Indexing"]
        RT["Supabase Realtime (Availability & Live Counts)"]
        Storage["Supabase Storage (Avatars & Resumes)"]
    end

    subgraph Services["Auxiliary Services"]
        Express["Node.js / Express Gateway (Webhooks & Orchestration)"]
        ML["Python FastAPI ML Service (Scikit-learn Ranking)"]
    end

    UI --> Store
    UI --> Query
    UI --> Native
    Query --> LocalDB
    Query --> Auth
    Query --> DB
    Query --> RT
    Query --> Storage
    Query --> Express
    Express --> ML
    Express --> DB
```

---

## 3. Core System Workflows

### 3.1 Role-Aware Navigation & Onboarding Flow
1. App boots via `src/app/_layout.js`, loads Inter fonts, initializes `ThemeProvider` (Light/Dark), `QueryClientProvider`, and hydrates persisted onboarding/role/auth state.
2. First-time users experience the **3-slide Interactive Onboarding Carousel** introducing:
   - Geospatial Job & Gig Discovery across Punjab
   - Live Compass + Camera AR Opportunity Overlays
   - Consent-first Employer Matching & PGRKAM Skill/Counselling Initiatives
3. Users select a role (**Candidate**, **Employer**, or **Administrator**) and enter either the authentication flow (Phase 2) or explore the role-aware shell:
   - **Candidate Tabs (`(candidate)`):** Home, Explore, AR Camera, Saved, Profile
   - **Employer Tabs (`(employer)`):** Dashboard, Jobs, Discover Candidates, Analytics, Profile
   - **Admin Shell (`(admin)`):** Overview, Verification, Moderation, Analytics

### 3.2 Geospatial AR Discovery Workflow (Target Architecture)
```mermaid
sequenceDiagram
    participant U as Candidate
    participant App as Mobile App
    participant Sensors as GPS + Magnetometer
    participant DB as Supabase Geospatial DB

    U->>App: Open AR Camera tab
    App->>Sensors: Request Camera + Location permissions
    Sensors-->>App: Lat/Lng + Compass Heading (0-360 deg)
    App->>DB: Query opportunities within radius (km)
    DB-->>App: Opportunities with coordinates & metadata
    App->>App: Compute Haversine distance & true bearing
    App->>App: Map relative angle (bearing - heading) to screen X/Y
    U->>App: Tap floating ARJobMarker
    App-->>U: Haptic feedback + AR Detail Bottom Sheet
```

### 3.3 Security & Privacy Boundaries
- **Row Level Security (RLS):** All database tables enforce PostgreSQL RLS policies; frontend role state is strictly for UX routing and never trusted for authorization.
- **Token Storage:** Auth tokens are stored in `expo-secure-store` on iOS/Android (with safe fallback on web).
- **Candidate Privacy:** Exact GPS coordinates are never exposed to employers; proximity discovery uses server-side distance calculations and explicit candidate availability/consent flags.
- **No Secret Leakage:** Only `EXPO_PUBLIC_*` non-secret keys exist in client bundles.

---

## 4. Expo Go vs. Development Build Constraints

| Feature | Expo Go Status | Development Build Notes |
|---|---|---|
| Expo Router, Reanimated, LinearGradient, Haptics | Fully supported | Supported |
| `expo-location`, `expo-camera`, `expo-sensors` (Geospatial AR) | Fully supported | Supported |
| `expo-notifications` (Local notifications) | Fully supported | Remote push tokens on Android SDK 53+ require Development Build |
| `react-native-maps` | Supported with Expo Go defaults | Custom native map providers/styling require Dev Build |
| Full ARKit / ARCore 6DoF spatial anchors | Not supported in Expo Go | Future upgrade path documented separately |
