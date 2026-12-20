# AirSeek

[中文使用说明](README.zh-CN.md)

**All-band self-learning SDR scanner for the M5Stack Cardputer Zero (Gh0st OS & stock firmware).**

Built in pure Rust on Gh0st OS SDK v1 (`gh0st-app`), designed for low CPU/RAM usage and battery-friendly portable scanning with an RTL-SDR USB dongle (e.g. RTL-SDR Blog V3/V4).

## Wi-Fi remote

1. Connect the Cardputer Zero and your phone or computer to the same trusted Wi-Fi network. Press **I** from the radio or Digital Recon screen, open the displayed URL and enter the six-digit code within 90 seconds. Press **Enter** on the device to dismiss the code. Each code works once. After five failed attempts, press **I** for a new one. Pairing a new browser revokes the old session.
2. Use the sidebar on a computer or the bottom tabs on a phone. Both offer Radio, Channels, Spectrum, Digital and Settings in English and Simplified Chinese. Opening a tab leaves the receiver on its current task. Close any device submenus before changing settings remotely.
3. Select **Controls Only** to keep audio on the device, or **Listen Here** for 16 kHz mono in the browser. Tap the output bar for volume. **Play on Device** or **J** on the device returns audio locally. Closing the page releases playback. After an unexpected disconnect, the device takes back audio in about three seconds.
4. Press **U** to turn the service off. A paired session expires after 90 seconds without requests. The service shuts down after about five minutes without activity, when the Wi-Fi address changes, or when AirSeek leaves the foreground.

The service is off by default and binds the private IPv4 address of wlan0 on port 8765. HTTP traffic is unencrypted. Use a trusted private network and keep this port off the public internet. The app must remain in the foreground.

## Volume controls

- On the device, open `8` → **Audio** and use Left / Right. `Fn + S` and `Fn + D` decrease and increase system volume by five percentage points. `Fn + A` toggles system mute.
- **AirSeek Volume** controls local playback only. It starts at 75% and persists on the device, including 0%. Adjusting volume leaves the tuner running.
- Open **Settings → Audio** or tap the output bar in the browser. System volume, mute and AirSeek volume are shared with the device. **Web Volume** is independent and saved in this browser, initially 75%.
- Returning audio to the device restores its own levels. For silence, check the output destination, mute, both device levels and squelch.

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
  - Radio, ADS-B, AIS and rtl_433 share a single local `rtl_tcp` connection across mode changes. AirSeek detects Mode S frames from I/Q directly and pipes sensor samples to `rtl_433` on stdin.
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
| `w` / `t` | Spectrum / Digital Recon |
| `i` / `j` / `u` | Show pairing code / Return audio to device / Disable Wi-Fi remote |
| `8` | Menu (Step, Gain, Modulation, Hang time, Source, Keep awake) |

## Digital Recon

Select **USB RTL-SDR** as the source for live reception. Press `T` to start ADS-B and `5` to cycle modes. On the web, open **Digital**, select the mode and press **Start Decoder**. Switching to another mode or changing the active rtl_433 frequency starts a new count. A single SDR runs one task at a time. Decoding pauses radio audio. Use **Resume Radio**, **Stop Decoder** or `Esc` on the device to return to the previous frequency. A connected browser that had audio resumes it when the squelch opens.

| Mode | Frequency and data | Device key `6` |
| --- | --- | --- |
| ADS-B | 1090 MHz. Aircraft address, callsign, altitude, speed, heading and position when available | Cycle 50 / 100 / 200 km |
| AIS | 161.975 and 162.025 MHz together. MMSI, channel, position, speed and vessel details when broadcast | Cycle 50 / 100 / 200 km |
| rtl_433 | Sensor ID, readings and TPMS status for supported transmissions | Toggle 433.92 / 868.3 MHz |

### Check live data on both screens

- Leave each mode on for several minutes. Compare the device's `f` counter with **frames** in Digital. The counters cover the current run. Several frames can update one target. The browser refreshes periodically, so compare again after the next refresh if a message has just arrived.
- Use **List Only** / **Show Radar** or `7` / `Enter` on the device. Both screens share the view and range. The LCD shows up to five rows beside the radar or six per list page. The web list can show up to 128 recent targets. Select a row for details. Results without coordinates or outside the radius still appear in the list. The radius changes the drawing only.
- **Waiting for messages** with zero frames means the decoder is running but has no accepted frames yet. Check antenna placement and nearby traffic or sensor activity. Try each rtl_433 frequency separately. If the decoder stops, check the USB connection and close other apps using the dongle.
- Logs in `~/.local/share/airseek/` are named `adsb_log.jsonl`, `ais_log.jsonl` and `rtl433_log.jsonl`. ADS-B logs only the first, fifth and every 30th message per tracked aircraft. Use the live counter for totals. Check logs for location and device identifiers before sharing.

### Set the receiver location

In web **Settings**, enter the receiver's GPS latitude and longitude in decimal degrees and save to the device. In ADS-B or AIS, press `R` to set the receiver location, or press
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
  to 128 recent aircraft. The frame count remains cumulative for the session.
- Country labels reflect known address allocations. Unmapped aircraft
  addresses display `??`.

## Build & Package

```sh
rustup target add aarch64-unknown-linux-musl
cargo build --release --locked --target aarch64-unknown-linux-musl
./build-deb.sh
```

Copy the resulting ARM64 package to the Cardputer Zero. Exit AirSeek and run
`sudo apt install ./airseek_0.5.0+local5_arm64.deb` on the device. The package
embeds the web assets in AirSeek and installs both guides in `/usr/share/doc/airseek/`.

## License

MIT — see [LICENSE](LICENSE).
