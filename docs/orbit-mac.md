# Mac launch limits

Run `npm ci`, then `npm run tauri dev` with Node 24, Rust and Xcode command line tools.

| Environment variable | Default |
| --- | ---: |
| ORBIT_CLIENTS | 4 |
| ORBIT_MEMORY_MB | 4800 |
| ORBIT_RESERVE_MB | 1200 |

Before launching, Orbit reserves the larger of the configured reserve and the largest detected player footprint. Running clients can grow beyond the budget.

Orbit checks saved FPS and graphics settings before launch. Roblox may ignore them. The Mac online counter is disabled.

Reapply **Max Alts** and restart players. Low graphics + lighter rendering at 5 FPS requests legacy resolution (`-AppleMagnifiedMode YES`). Set `-AppleMagnifiedMode NO` in Launch arguments to opt out. Retina text may look blurry.

Texture 0 is the lowest quality. Flags are temporarily written beside the player in `Contents/MacOS/ClientSettings/ClientAppSettings.json` and restored after the startup check. If the bundle is read-only, disable lighter rendering to launch without flags.
