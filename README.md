# Solo Leveling Gamified Productivity App

A real-life gamified productivity and habit-tracking Android application inspired by the **Solo Leveling** webtoon/anime "System" interface.

## Core Features
- **The System HUD**: A futuristic dark theme with semi-translucent glassmorphic cards and glowing neon blue/cyan accents.
- **Custom Quests**: Create daily habit quests with custom types:
  - Checkbox (e.g. *Meditation*)
  - Counter (e.g. *Pushups: 0 / 100*)
- **RPG Stat System**: Assign quests to boost specific real-life attributes:
  - **STR** (Strength) - Exercises, gym workouts
  - **VIT** (Vitality) - Healthy eating, good sleep, hydration
  - **AGI** (Agility) - Stretching, cardio, flexibility
  - **INT** (Intelligence) - Reading, studying, coding
  - **SEN** (Sense) - Meditation, planning, mindfulness
- **Leveling & Hunter Ranks**: Earn XP from quests to increase your level and rank up from **E-Rank** all the way to **National Level Hunter**.
- **Custom Rewards Store**: Earn Gold by completing quests, and spend it on self-defined rewards (e.g., "1 hour of gaming" or "cheat meal") to maintain motivation.

## Project Structure
- `app/`: The Android application code.
- `docs/`: Design and architectural documentation.
  - [implementation_plan.md](docs/implementation_plan.md): The detailed roadmap and technical design patterns.

## Tech Stack
- **Language**: Kotlin
- **UI Framework**: Jetpack Compose
- **Local Database**: Room DB (SQLite)
- **Architecture**: MVVM with Repository Pattern (Offline-first)
