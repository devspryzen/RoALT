# Mac launch limits

Run `npm ci`, then `npm run tauri dev` with Node 24, Rust and Xcode command line tools.

| Environment variable | Default |
| --- | ---: |
| ORBIT_CLIENTS | 4 |
| ORBIT_MEMORY_MB | 4800 |
| ORBIT_RESERVE_MB | 1200 |

Before launching, Orbit reserves the larger of the configured reserve and the largest detected player footprint. Running clients can grow beyond the budget.

Orbit checks saved FPS and graphics settings before launch. Roblox may ignore them. The Mac online counter is disabled.
