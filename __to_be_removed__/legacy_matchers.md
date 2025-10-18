# Legacy match-check snippets (migrated off runtime)

This file preserves removed legacy algorithms for reference only. They are no longer used at runtime.

## controllers/gameController.ts (InteractionHandler)

- `predictSwapOutcome(...)`
- `checkForMatches(...)`
- `checkPositionForMatch(...)` (while-based scan)

These have been replaced by a single entry using `MatchService.canSwap(...)`.

## game/ui/gameViewCmpt.ts (UI layer)

- `checkPotentialMatch(grid: gridCmpt): boolean`
- `detectMatches()` legacy horizontal/vertical scanning loop (now replaced by `MatchService.hasAnyMatch`).
- `detectPossibleMoves()` legacy fallback path removed; now uses `MatchService.canSwap` only.

Note: `_checkHorizontal/_checkVertical` are still used by the elimination pipeline to construct match groups; they remain until the elimination pipeline is refactored to the service layer in a future step.

