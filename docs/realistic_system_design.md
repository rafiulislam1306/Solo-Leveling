# Realistic Solo Leveling "System" Design - Consolidated Blueprint

This is the master design document for a realistic, magic-free life-gamification productivity framework based on *Solo Leveling*. It is designed to optimize human biology, sleep, focus, and physical energy using cognitive psychology (Mindful Friction) and behavioral science (Loss Aversion).

---

## 1. THE NON-NEGOTIABLE DAILY QUEST [Q]

Every day, the System delivers a locked set of baseline biological, physical, and cognitive habits. They are non-negotiable—designed to keep your body and brain operating at 100% capacity.

### [Q-Circadian] Energy & Circadian Reset
*   **Target C1 (Sunlight)**: Spend 10 minutes outdoors in direct natural light before 9:00 AM (20–30 minutes if cloudy).
    *   *The System*: Integrates with a Weather & GPS API to calculate exact local sunrise. The HUD displays your dynamically adjusted sunlight target based on real-time cloud cover.
*   **Target C2 (Hydration Onboarding)**: Consume a personalized volume of water with a pinch of mineral salt immediately upon waking.
    *   *The System*: During first-time onboarding, you input your Weight, Activity Level, and Climate. 
    *   *The Math*: Total Daily Hydration = `Weight in kg * 35 ml`. Morning Hydration is locked at exactly **20% of your daily total** (e.g., 600ml for a 3,000ml total). No guesswork.
*   **Target C3 (Caffeine Buffer & Guidance)**: Delay caffeine intake for exactly 90 minutes after your wake-up time.
    *   *The System*: Displays an active morning **Caffeine Detox Countdown** in the HUD. If you attempt to log caffeine during this countdown, the app intercepts with active biological coaching:
        `[SYSTEM WARNING: Early caffeine blocks adenosine clearance, guaranteeing an afternoon crash at ~2:00 PM. Tap "Proceed" to log anyway, or "Cancel" to wait.]`

### [Q-Physical] Physical Kinetic Activation
*   **Target P1 (Automated Calisthenics Routine)**: Complete a pre-set, scientifically optimized 10-minute bodyweight routine that alternates daily.
    *   *The System*: Eliminates decision fatigue entirely. Press "Start" in the HUD to run a built-in guide showing form diagrams and countdown timers.
    *   *Day A (Strength & Posture)*: Air Squats (3 sets of 15), Pushups (3 sets of 10), Glute Bridges (3 sets of 15 - specifically targets Gluteal Amnesia caused by desk sitting to protect the lower back).
    *   *Day B (Core & Spine Mobility)*: Plank Hold (3 sets of 45s), Cat-Cow Stretch (3 sets of 10), Bird-Dogs (3 sets of 10 - contralateral posterior chain activation for lower back protection).
    *   *RPG Progression*: As your **STR (Strength)** stat grows from completed workouts, the System automatically increments rep targets by +1, scaling the workout to your physical progress.
*   **Target P2 (Dynamic Step System)**: Achieve a daily baseline of 8,000 steps.
    *   *The System*: Blends movement into a busy freelancer's routine without requiring large dedicated walking blocks:
        1. *Morning Baseline*: A 5-minute walk post-workout (~700 steps).
        2. *Focus Resets*: A 3-minute walking break (~300 steps) prompted between 90-minute Deep Focus blocks.
        3. *Family Transition*: A 15-minute post-dinner walk with your family (~2,000 steps).
        4. *Natural Household Movement*: Coerces the remaining ~3,800 steps naturally.
    *   *Progression Engine*: Starts at your current average (e.g., 5,000 steps). Hitting your target for **3 consecutive days** "Levels Up" the quest by **+500 steps** until you reach the optimal 8,000 baseline.

### [Q-Cognitive] Attention & Focus Isolation
*   **Target F1 (The Deep Raid Focus Lock)**: Complete one 90-minute deep work block with 100% phone isolation.
    *   *The System*: You do not need to leave your phone in another room. It stays on your desk, but enters **Dungeon Raid Mode** (strict full-screen HUD lockout screen; swiping away or opening other apps is blocked).
    *   *Phone Lifting Detection*: Uses the phone's accelerometer/gyroscope. If you pick up or move the phone during the block, the screen flashes red and a haptic vibration triggers: `[SYSTEM WARNING: Movement detected. Stay focused, Hunter.]`
*   **Target F2 (System OS Morning Boot Mode)**: Spend your first 2 hours awake completely screen-free.
    *   *The System*: The app acts as the **Main OS** of your phone immediately upon waking (e.g., 4:15 AM to 6:15 AM). 
    *   *Morning Lockout*: The standard home screen is overridden. You cannot open other apps. The HUD displays *only* your morning quests (Sunlight, Hydration, Exercise).
    *   *Notification Shield*: Mutes all social, email, and work apps. **Emergency Contacts Only** (calls/texts from whitelisted family are permitted to ring through).

### [Q-Recovery] Sleep Hygiene & Restoration
*   **Target R1 (Warm Light Transition)**: Shifting to a warm, red-shifted spectrum 90 minutes before bed (9:30 PM).
    *   *The System*: Automatically forces your phone display into **"Circadian Amber Mode"** (zero blue light) and triggers a low-level haptic prompt to dim overhead lights.
*   **Target R2 (Smart Sleep Wake-Up)**: Sleep exactly 5 hours consistently (e.g., 11:00 PM to 4:00 AM).
    *   *The System*: Uses the **Android Sleep API** to automatically detect exactly when you fall asleep (via motion, light, screen-touch inactivity, and background audio states) without requiring manual buttons.
    *   *Dynamic Alarm*: Automatically schedules your wake-up alarm exactly **5 hours** after sleep onset, ensuring you wake up at the end of a natural sleep cycle without oversleeping.
*   **Target R3 (PC & Phone Shutdown Curfew)**: Power down all screens exactly 45 minutes before sleep (10:15 PM).
    *   *The System*: At 10:15 PM, triggers the **System Power-Down Sequence**:
        1. *PC Lockout (Companion App)*: A 60-second warning countdown covers your computer screen: `[SYSTEM COMMAND: Freelance Dungeon Closing. Lockout in 60s.]`. At 10:16 PM, it locks the PC screen.
        2. *Phone Grayscale Lock*: Grayscales your phone screen and locks out all work, email, and social apps.
        3. *Wind-Down Verification*: To clear the evening quest, you must verify the "PC Shutdown Successful" prompt in your app and put the phone flat on your nightstand.

---

## 2. THE PENALTY ZONE [P]

If any of your Non-Negotiable Daily Quests are incomplete when your sleep onset is detected, the System forcefully enters **"Penalty Mode"** for the following day to restore your baseline.

*   **Sanction P1 (Gold Debt - Loss Aversion)**: The System immediately deducts **-50 Gold** from your balance. If your balance goes negative, you enter **"Gold Debt"**, which completely freezes the Custom Store (you cannot purchase video games, streaming, or cheat meals) until you earn enough Gold to pay off the debt.
*   **Sanction P2 (Extended Lockout)**: The **System OS Morning Boot Mode** on the penalty day is extended from 2 hours to **3 hours** (e.g., 4:00 AM to 7:00 AM), enforcing an extended digital quarantine.
*   **Sanction P3 (The Survival Quest)**: A high-friction **"Survival Quest"** is forcefully injected into your daily quest log, which must be cleared before 12:00 PM (noon) to lift sanctions:
    *   *Option A (Physical)*: Perform **100 bodyweight squats** (lower-body circulatory reset).
    *   *Option B (Mindful)*: Complete **15 minutes of deep breathing/meditation** (calms autonomic nervous system stress).
    *   *Reward*: Clearing the Survival Quest immediately wipes out **30 Gold of your debt**, lifts the Extended Lockout early, and restores decayed Sense (SEN) stats.

---

## 3. HUNTER RANK ASSESSMENTS [R]

Your official "Hunter Rank" is determined dynamically by connecting the app to real fitness biomarkers and cognitive tests, providing highly rewarding, verifiable milestones.

### [R2] Physical Rank Standards (Strength/Agility/Vitality)
*   **E-Rank (Beginner)**: Resting Heart Rate (RHR) > 75 bpm | VO2 Max < 35 | Plank < 1 minute.
*   **C-Rank**: RHR 65-70 bpm | VO2 Max 40-45 | Plank 2.5 minutes.
*   **S-Rank (Elite)**: RHR < 50 bpm | VO2 Max > 55 | Plank 5+ minutes.

### [R3] Cognitive Rank Standards (Intelligence/Sense)
*   **E-Rank**: Cannot execute focused cognitive work for 20 minutes without checking the phone.
*   **S-Rank**: Executing a 90-minute deep work block with 100% phone isolation.

---

## 4. THE STATS ATTRIBUTE SYSTEM [S]

*   **Strength (STR)**: Upgraded via logged physical workouts and calisthenics repetition volume.
    *   *Perk*: Higher STR reduces physical repetition targets for Emergency and Survival Quests.
*   **Vitality (VIT)**: Upgraded via sleep quality scores, hydration tracking, and clean eating.
    *   *Perk*: Higher VIT speeds up detox recovery times and unlocks Streak Protection Shields.
*   **Agility (AGI)**: Upgraded via running pace, VO2 Max cardio minutes, and mobility stretching.
*   **Intelligence (INT)**: Upgraded via deliberate deep work hours, skill practice, and coding time.
    *   *Perk*: Higher INT increases the Gold and XP multiplier from focus-based Dungeons.
*   **Sense (SEN)**: Upgraded via meditation minutes, daily planning, and screen-free hours.
    *   *Perk*: Higher SEN boosts your *Distraction Shield* (reduces the Gold Tax rate and grants daily free distraction minutes).

---

## 5. THE DOPAMINE EXCHANGE STORE [E]

### [E1] Earning Gold
You earn **Gold** purely by completing your Daily Quests (+10 G each) and executing focused deep work blocks (+1 G per 5 minutes of focused time).

### [E2] The Dopamine Lock (Leisure Costs)
All high-dopamine activities in your real life are locked behind a Gold cost. To do them, you must spend your earned Gold:
*   `[E2-Gaming]`: 1 hour of video games = 50 Gold.
*   `[E2-Streaming]`: 1 hour of Netflix/YouTube = 30 Gold.
*   `[E2-CheatMeal]`: Eating a cheat meal or junk food = 150 Gold.
*   `[E2-Social]`: 30 minutes of social media scrolling = 40 Gold.
