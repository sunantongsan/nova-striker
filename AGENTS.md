# Nova RTS visual quality

The owner requires bright, cute, relaxing cartoon art with pastel colors, rounded forms and readable dimensional highlights. Avoid black/dark themes.

Implement the approved visual reference faithfully in the actual game. Do not replace detailed approved artwork with flat geometric placeholders, plain platforms, or simplified connectors. Preserve the reference's forms, materials, edges, lighting and decorations while keeping building placement unobstructed.

Before presenting a visual change as finished, inspect screenshots rendered by the integrated game at phone sizes and compare them against the approved reference. A passing code test or generated concept alone is not visual acceptance. Show the owner actual in-game screenshots before publishing replacement artwork when approval is pending. Never claim an unreviewed picture matches the reference.

Base environments must be accessible from Construction. Meadow and desert are free. Ocean and sky are cosmetic, permanent per-account unlocks costing 50 NOVA each or four server-verified rewarded videos per environment (raised from two in patch 168 so NOVA is the better deal). Do not reset ownership or progress when replacing artwork.

# Patch publishing preference (owner, 2026-11-21)
When the owner asks to fix NOVA, complete the fix, run the relevant tests, and publish the game-content patch through the existing main-branch deployment without asking for confirmation again. The owner explicitly authorized this for future fixes as well. Pause only for a concrete new risk or an action outside the requested fix; explain the reason.

# Duck War in-game updates

The Android app replacing Nova uses two feeds. For native version 53, the Duck base loads from `features/duck-base/`. Edit the scripts there and increment `duckBase.contentVersion` in `patch-config.json` when publishing a base change. Include all previously published artwork overrides in `features/duck-base/assets/` alongside any new WebP files. Images without overrides come from the installed app. Keep the existing Duck save key and game origin across patches.

Player-service menus use the existing service content version. Run the game tests and `node scripts/patch.cjs` before publishing. Verify the live manifests under `/patches/duck/native-53/` and `/patches/test/native-53/` against the build. Android SDK, permissions, and native bridge changes need a Play build.

# Duck reward screens

Keep reward choices to one tap. Use short labels and show the standard and optional video buttons side by side, fully visible on small landscape screens. After an earned video, return to gameplay automatically and credit the verified reward without a second claim or return button.
