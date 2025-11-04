Paper-Note UI Overhaul (Result & Challenge Modals)

Scope
- Refactor styles only (no gameplay/logic change)
- Targets:
  - ui2/inGameOptions (Settings modal in-game)
  - ui2/challengeView (Level start modal)
  - ui2/resultBoard (Result modal; visual alignment)

Safety / Rollback
- Backups saved under temp/paper_note_backup_YYYYMMDD_HHMMSS (prefabs + meta)
- No file deletions; deprecated visuals will be kept but deactivated
- No git commits are made until requested

Assets (to be provided)
- assets/res/ui/common/panel_paper_9.png (SLICED, Insets 24)
- assets/res/ui/common/btn_outline_9.png (SLICED, Insets 12)

Design Tokens
- Colors
  - paper:       #FFF7ED
  - stroke:      #D6BFA3
  - textPrimary: #14532D
  - textSub:     #6B7280
  - accentAmber: #F59E0B
  - accentBlue:  #2563EB
  - okGreen:     #10B981
  - chipOffBg:   #F1F5F9
  - chipOnBg:    #ECFDF5
- Shadow: 0 8 24 rgba(79,59,35,0.22)
- Radii: panel=20, button=24, chip=18
- Fonts: title=PingFang SC Semibold, body=PingFang SC (fallback to system)

Implementation Notes
- Keep all PathMap node names and hierarchy unchanged
- Replace SpriteFrames with new 9-slice bases on bg/button nodes
- Use Layout + Widget for spacing/centering (no breaking paths)
- Chips reuse existing on/off nodes (no Toggle state machine)
- Close button is unified 32px circle with ✕ label
- Optional: modal tween in (opacity 0→255, y +24→0, 200ms, quadOut)

Verification
- Buttons invoke original callbacks
- Chips toggle via existing on/off show logic
- Tool select in challengeView remains consistent
- Multi-device layout checks (iPhone 12/13/14, iPad)
