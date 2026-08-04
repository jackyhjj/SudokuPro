# Project Handover: Sudoku Pro (Web & iOS)

## 1. Project Overview
A professional, interactive web-based Sudoku game designed for mobile-first interaction. The game features dynamic board generation, real-time validation (5-mistake limit), an interactive custom onscreen numpad (no virtual keyboard required), and persistent cloud saves.

## 2. Tech Stack & Environment
* **Frontend:** Vanilla HTML5, CSS3, JavaScript (no framework).
* **Mobile Wrapper:** Capacitor.js (`@capacitor/core`, `@capacitor/ios`) for native iOS deployment via Xcode (Apple Silicon M4).
* **Backend & Auth:** Supabase (PostgreSQL + Supabase JS SDK v2).
* **Hosting:** Vercel (connected via GitHub repository).

## 3. Current Implementation Status
* **Core Mechanics:** Fully functional. Board generation, difficulty levels, crosshair highlighting, timer, and mistake limits are active.
* **Authentication:** Implemented using Supabase Email & Password Auth. (Note: "Confirm email" is currently turned OFF in the Supabase dashboard to facilitate rapid local testing).
* **Cloud Saving:** Integrated via Supabase SDK. Users can register, log in, save their current Sudoku board state (JSONB), and load it later.

## 4. Backend Architecture (Supabase)
### Database Schema
Table: `public.game_states`
* `id`: UUID (Primary Key)
* `user_id`: UUID (Foreign Key to `auth.users`, UNIQUE constraint)
* `board_data`: JSONB (Stores `current_board`, `timeElapsed`, and `mistakes`)
* `updated_at`: TIMESTAMPTZ

### Row Level Security (RLS)
RLS is ENABLED on `public.game_states` with the following policy:
```sql
CREATE POLICY "Users can manage their own game state"
ON public.game_states
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

## 5. Recent Fixes & Active Context (Important for Agent)
* **Namespace Collision Avoided:** The Supabase CDN v2 reserves the `supabase` global variable. To prevent a `Uncaught SyntaxError: redeclaration of non-configurable global property`, the client instance in `index.html` is explicitly named `supabaseClient`.
* **API Route:** The `supabaseUrl` in the frontend strictly uses the base URL (`https://bfcpipcvnbjpsslpsuga.supabase.co`) without the `/rest/v1/` endpoint appended.
* **Local Testing:** Google OAuth was discarded in favor of standard Email/Password to avoid `file:///` protocol and CORS redirect mismatch errors during local offline development.

## 6. Project Files Structure
* `index.html` (Monolithic entry point containing the game grid UI, Capacitor logic, Supabase SDK initialization, auth UI, and core JS mechanics).
* `ios/App` (Capacitor generated iOS native code - DO NOT modify manually, update via `npx cap copy ios`).

## 7. Immediate Next Steps / Roadmap
* **UI Refinement:** Position and style the raw HTML authentication inputs (`user-email`, `user-password`) seamlessly into the Sudoku UI.
* **Load State Handling:** Add UX feedback (spinners/alerts) while fetching the saved game state from Supabase.
* **Production Prep:** Re-enable Supabase Email Confirmations before officially linking the custom domain on Vercel.