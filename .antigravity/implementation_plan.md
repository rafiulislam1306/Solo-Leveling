# Implementation Plan - Solo Leveling Gamified Productivity App

Create a native Android productivity app based on the *Solo Leveling* "System" design, featuring customizable daily quests, character stats (Strength, Agility, Vitality, Intelligence, Sense), level progression with hunter ranks (E-Rank to S-Rank), and a custom rewards shop.

The app will be fully offline-first, storing all data locally using Room DB (SQLite) and featuring a high-fidelity "System HUD" dark/neon visual design.

## User Review Required

> [!IMPORTANT]
> **Aesthetic Target**: The UI will emulate the "System HUD" from the Solo Leveling webtoon/anime. This includes semi-translucent glass cards, glowing neon blue/cyan borders, and monospace/futuristic system text.
> 
> **Offline-first Architecture**: No accounts, login, or internet connection will be required. All quest and stat data will remain on your device.
> 
> **Architecture for Flexibility & Future Upgrades**:
> To ensure the app can be easily updated or upgraded in the future (even by a non-developer using AI guidance), the codebase will follow these principles:
> 1. **Centralized Game Rules (`SystemConfig`)**: All leveling formulas, XP rates, gold calculations, and hunter rank thresholds will live in a single config file. Adjusting balance will require changing just one file.
> 2. **Repository Pattern for Database Abstraction**: The ViewModel won't access Room DB directly. If you decide to add cloud syncing (e.g., Firebase) in the future, you will only need to change the Repository implementation, leaving the UI completely untouched.
> 3. **Modular Jetpack Compose Views**: Screens are divided into small, standalone, stateless UI components. Adding new screens or styling themes will be completely isolated.

## Open Questions

None. All core requirements were clarified during the grill-me session.

---

## Proposed Changes

We will create a new Jetpack Compose Android app in the workspace.

### Project Scaffolding
Initialize the project structure with the `empty-activity` template.

#### [NEW] [build.gradle.kts](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/build.gradle.kts)
Add Room DB, Coroutines, and Jetpack Compose dependencies. Enable Kotlin Serialization or custom model handling.

### Centralized Game Configuration
#### [NEW] [SystemConfig.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/config/SystemConfig.kt)
All game balance constants in one place:
- Hunter Rank thresholds (e.g. Level 10 for D-Rank, etc.)
- XP required formula (e.g. `level * 100`)
- Difficulty-to-Reward mapping (XP, Gold, and Stat Points awarded)
- Standard start stats

### Data Layer (Local SQLite Database using Room)
Create the database entities, DAOs, and the database class to store character state, daily quests, and shop rewards.

#### [NEW] [DatabaseEntities.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/data/DatabaseEntities.kt)
Contains:
- `CharacterStatsEntity`: Stores Level, XP, Gold, STR, AGI, VIT, INT, SEN, and equipped Title.
- `QuestEntity`: Stores ID, Name, Difficulty (EASY, MEDIUM, HARD), Type (CHECKBOX, COUNTER), TargetValue, CurrentValue, AssociatedStat, IsCompleted today, and last completed timestamp.
- `RewardEntity`: Stores ID, Name, GoldCost, PurchaseCount.

#### [NEW] [AppDatabase.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/data/AppDatabase.kt)
The Room Database definition and DAOs for database operations.

#### [NEW] [Repository.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/data/Repository.kt)
Abstract interface and SQLite implementation for data operations. This ensures decoupling of data source and presentation.

### Business Logic (ViewModel)
Manage state, level-up calculations, gold transactions, and database synchronization.

#### [NEW] [MainViewModel.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/ui/MainViewModel.kt)
Exposes state and processes intents (add quest, complete quest, buy reward, reset daily quests). Utilizes `SystemConfig` for rules.

### Presentation Layer (Jetpack Compose UI)
The System HUD dark theme and tabs.

#### [NEW] [Theme.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/ui/theme/Theme.kt)
Color palette:
- Background: Very deep blue/black (`#0B0E14`)
- Glass Card: Semi-translucent dark blue (`#171D28` with 80% opacity)
- Neon Cyan Glow: `#00E5FF`
- Neon Blue Glow: `#0082FF`
- Text: Pure White (`#FFFFFF`) and Light Gray (`#A0AABF`)
- Level/Gold Accents: Yellow/Gold (`#FFD700`)

#### [NEW] [StatusScreen.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/ui/screens/StatusScreen.kt)
Shows level, ranks, stats, and badges.

#### [NEW] [QuestScreen.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/ui/screens/QuestScreen.kt)
Quest list and creation form.

#### [NEW] [ShopScreen.kt](file:///c:/Users/Village/Documents/GitHub/Solo%20Leveling/app/src/main/java/com/sololeveling/productivity/ui/screens/ShopScreen.kt)
Reward store and purchase controls.

---

## Verification Plan

### Automated Tests
- Run Gradle build and unit tests to verify compile-time safety and dependency resolution.
- Verify Compose previews render without issues.

### Manual Verification
- Deploy app to an emulator.
- Add a counter quest ("Pushups", Target: 10, Difficulty: Easy, Stat: Strength) and increment to 10. Check if rewards are given.
- Check if XP overflow levels up the character and plays HUD visual effects.
- Create a shop reward, purchase it, and check that Gold is deducted.
