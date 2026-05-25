# Implementation Plan - Layer 0: The Ibadah Foundation

Implement the master foundation of the Solo Leveling productivity system: Layer 0, which tracks the 5 daily prayers dynamically calculated for Rangpur, Bangladesh using the Karachi Method. This foundation controls the rest of the daily quests and enforces consequences like Gold Freeze and Ibadah Debt.

## User Review Required

> [!IMPORTANT]
> - We will integrate the `adhan-java` library to calculate accurate local prayer times based on the Karachi Method. This ensures the system works 100% offline without API reliance.
> - We will update the `CharacterStatsEntity` to include `ibadahDebt` and `isGoldFrozen`.
> - We will create an `IbadahEntity` to track the 5 daily prayers and their completion status for the current day.

## Open Questions

> [!TIP]
> - Should we allow the user to input custom latitude/longitude later, or hardcode it to Rangpur, Bangladesh (25.7439° N, 89.2752° E) for now? (Plan assumes hardcoded for Rangpur initially per the blueprint).
> - Do you want a dedicated UI card at the very top of the "Quests" screen for the Ibadah Foundation, visually separating it from the regular Daily Quests?

## Proposed Changes

### Database Layer

#### [MODIFY] [DatabaseEntities.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/data/DatabaseEntities.kt)
- Update `CharacterStatsEntity`: Add `ibadahDebt: Int = 0` and `isGoldFrozen: Boolean = false`.
- Add `IbadahEntity`: 
  ```kotlin
  @Entity(tableName = "ibadah_tracking")
  data class IbadahEntity(
      @PrimaryKey val date: String, // YYYY-MM-DD
      val fajrCompleted: Boolean,
      val dhuhrCompleted: Boolean,
      val asrCompleted: Boolean,
      val maghribCompleted: Boolean,
      val ishaCompleted: Boolean,
      val qadaRequired: Int // Number of missed prayers needing make-up
  )
  ```

#### [MODIFY] [AppDatabase.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/data/AppDatabase.kt)
- Add `IbadahDao` interface.
- Update `AppDatabase` version and add `IbadahEntity` to entities.

#### [MODIFY] [Repository.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/data/Repository.kt)
- Implement `getIbadahForDate`, `updateIbadah`, and `logQada` methods.

### Build Configuration

#### [MODIFY] [build.gradle.kts](file:///e:/GitHub/Solo-Leveling/app/build.gradle.kts)
- Add `implementation("com.batoulapps.adhan:adhan:1.2.1")` for offline prayer time calculations.

### Logic Layer

#### [NEW] [PrayerTimeCalculator.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/util/PrayerTimeCalculator.kt)
- Wrapper around `adhan-java` to fetch today's prayer times for Rangpur using the Karachi parameter.

#### [MODIFY] [MainScreenViewModel.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/ui/main/MainScreenViewModel.kt)
- Add logic to calculate prayer times dynamically on startup.
- Add logic to handle checking off a prayer.
- Add logic for the end-of-day calculation: if any prayer is missed, set `isGoldFrozen = true` and `ibadahDebt += 1`.
- Add logic for `logQada()`: unfreezes gold if all qadas are cleared, and decrements `ibadahDebt`.

### UI Layer

#### [MODIFY] [QuestScreen.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/ui/screens/QuestScreen.kt)
- Render the **Layer 0 - Ibadah Foundation** card at the very top.
- Display the dynamic times for each of the 5 prayers.
- Display "Qada Required" if applicable.

#### [MODIFY] [ShopScreen.kt](file:///e:/GitHub/Solo-Leveling/app/src/main/java/com/example/sololevelingproductivity/ui/screens/ShopScreen.kt)
- If `isGoldFrozen` is true, disable all purchase buttons and display a warning banner: "[SYSTEM WARNING: GOLD FROZEN. COMPLETE QADA TO UNLOCK]".

## Verification Plan

### Manual Verification
- Verify the Adhan library correctly outputs prayer times for Rangpur.
- Check off prayers in the UI and verify database updates.
- Simulate missing a prayer and observe the Gold Freeze state activating in the Shop tab.
- Log a Qada and verify the Gold Freeze lifts.
