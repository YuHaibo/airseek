# AirSeek

[中文使用说明](README.zh-CN.md)

**All-band self-learning SDR scanner for the M5Stack Cardputer Zero (Gh0st OS & stock firmware).**

Built in pure Rust on Gh0st OS SDK v1 (`gh0st-app`), designed for low CPU/RAM usage and battery-friendly portable scanning with an RTL-SDR USB dongle (e.g. RTL-SDR Blog V3/V4).

## Features

- **9 Bands (AM / NFM / WFM):**
  - Airband (`118–137 MHz`, AM, `25k` / `8.33k`)
  - FM Broadcast (`87.5–108 MHz`, WFM, 50 µs de-emphasis)
  - 2m Amateur (`144–146 MHz`, NFM, CTCSS high-pass filter)
  - Marine VHF (`156–162 MHz`, NFM)
  - 70cm Amateur (`430–440 MHz`, NFM)
  - PMR446 (`446.00625–446.19375 MHz`, NFM, 16 EU channels)
  - UHF MilAir (`225–400 MHz`, AM)
  - CB 27 MHz (`26.965–27.405 MHz`, NFM/AM)
  - Wide / All (`24–1700 MHz`, selectable AM/NFM/WFM)
- **Self-Learning Monitor Mode (`5`):**
  - **Learn + Hop**, **Hop Only**, and **Silent Map** modes.
  - Groups active frequencies into minimal `680 kHz` FFT windows for rapid hopping.
- **Voice Activity Detection (VAD, `v`):**
  - Verifies human speech (`CHK` → `VOICE`) before opening audio or logging to your Zone, rejecting unmodulated birdies, chirps, and static hiss.
- **Persistent Zones (`o`) & Extensible Databases:**
  - Automatically labels stations and names Zones from dominant local sites (e.g. `EBAW-EBBR`).
  - Preloaded Benelux Airband, Benelux 2m/70cm Repeaters, and EU Marine/PMR databases in `~/.local/share/airseek/db/*.tsv` — drop in extra `.tsv` files for any country or service.
- **Battery-Friendly Active-Only Lifecycle:**
  - Cleanly stops USB RTL-SDR (`rtl_tcp`) and audio (`paplay`) when paused or in the background.

## Controls

| Key | Action |
|---|---|
| `Left` / `Right` (`Z`/`C`) | Step frequency down / up |
| `Up` / `Down` (`F`/`X`) | Adjust SNR squelch threshold (+dB) |
| `5` (`Mon`) | Toggle Monitor mode |
| `6` (`Next` / `Seek>`) | Hop to next active channel / Seek up |
| `7` (`Skip`) | Skip current frequency and continue |
| `Space` / `Enter` | Toggle Hold / Monitor |
| `b` | Switch Band |
| `l` | Open Active Channels list |
| `o` | Open Zones manager |
| `g` | Enter frequency directly |
| `v` | Toggle Voice filter (VAD) |
| `8` | Menu (Step, Gain, Modulation, Hang time, Source, Keep awake) |

## Digital Recon receiver location

Press `T` to enter Digital Recon. Use `5` to switch between ADS-B, AIS and
rtl_433. In ADS-B or AIS, press `R` to set the receiver location, or press
`7` when the screen shows **Set RX**. Enter latitude then longitude in
decimal degrees, for example `30.27,120.15`. West and south are negative.
The keypad also accepts a space between coordinates and `*` as a decimal
point. Saving a changed location restarts the current decoder.

AirSeek stores the coordinates locally in `~/.local/share/airseek/receiver.txt`.
You can edit this file directly while Digital Recon is closed. Use one line
with a decimal point and a comma separator. Remove the file to clear the
reference. Update the location when travelling.

- Without a valid location, the list stays available. ADS-B requires a recent
  even/odd airborne CPR pair for position. AIS reports its own coordinates.
  Receiver distances and radar are unavailable until a location is set.
- With a location, press `7` to alternate between the list and radar and
  `6` to change range. Single-frame airborne CPR assumes a nearby receiver
  within 180 nautical miles. A distant or incorrect reference can produce
  ambiguous positions. Only demo mode uses the Antwerp reference.
- Aircraft disappear after 60 seconds without messages. The list shows up
  to 40 recent aircraft. The frame count remains cumulative for the session.
- Country labels reflect known address allocations. Unmapped aircraft
  addresses display `??`. Existing JSONL logs are left unchanged.

## Build & Package

```sh
rustup target add aarch64-unknown-linux-musl
cargo build --release --target aarch64-unknown-linux-musl
./build-deb.sh
sudo apt install -y ./airseek_0.3.1_arm64.deb
```

## License

MIT — see [LICENSE](LICENSE).
