use gh0st_app::codes;
use gh0st_core::evdev;
use std::{
    process::Command,
    time::{Duration, Instant},
};

const SINK: &str = "@DEFAULT_AUDIO_SINK@";
#[derive(Default)]
pub struct Mixer {
    pub level: Option<u8>,
    pub muted: bool,
    last: Option<Instant>,
    keyboard: Option<evdev::Device>,
    pending: Option<(Instant, i16, bool)>,
}
impl Mixer {
    pub fn foreground(&mut self, on: bool) {
        self.keyboard = None;
        self.pending = None;
        if on {
            self.refresh();
            // Under Gh0st the shell owns global shortcuts. On standalone
            // launch use a non-exclusive reader, including while menus are open.
            if std::env::var_os("GH0ST_SHELL_FD").is_none()
                && !std::env::args().any(|s| s == "--sim")
            {
                self.keyboard = evdev::find().and_then(|p| evdev::Device::open(&p).ok());
            }
        }
    }
    fn refresh(&mut self) {
        self.last = Some(Instant::now());
        if let Ok(out) = Command::new("wpctl").args(["get-volume", SINK]).output() {
            let line = String::from_utf8_lossy(&out.stdout);
            if let Some(n) = line
                .split_whitespace()
                .nth(1)
                .and_then(|v| v.parse::<f32>().ok())
            {
                self.level = Some((n * 100.).round().clamp(0., 100.) as u8);
                self.muted = line.contains("[MUTED]");
            }
        }
    }
    fn set(&mut self, op: &str, value: &str) -> bool {
        let _ = Command::new("wpctl").args([op, SINK, value]).output();
        self.refresh();
        self.level.is_some()
    }
    pub fn volume(&mut self, n: u8) -> bool {
        self.set("set-volume", &format!("{n}%")) && self.level == Some(n)
    }
    pub fn mute(&mut self, on: bool) -> bool {
        self.set("set-mute", if on { "1" } else { "0" }) && self.muted == on
    }
    pub fn step(&mut self, d: i16) {
        if let Some(v) = self.level {
            self.volume((i16::from(v) + d).clamp(0, 100) as u8);
        }
    }
    pub fn label(&self) -> String {
        match self.level {
            None => "Unavailable".into(),
            Some(n) => format!("{n}%{}", if self.muted { " muted" } else { "" }),
        }
    }
    pub fn needs_page_keys(&self) -> bool {
        self.keyboard.is_none() && std::env::var_os("GH0ST_SHELL_FD").is_none()
    }
    pub fn key(&mut self, c: u16) {
        let delta = match c {
            codes::VOLUMEUP => 5,
            codes::VOLUMEDOWN => -5,
            codes::MUTE => 0,
            _ => return,
        };
        let p = self.pending.get_or_insert((Instant::now(), 0, false));
        p.1 += delta;
        p.2 ^= delta == 0;
    }
    pub fn poll(&mut self) -> bool {
        if let Some(k) = &self.keyboard {
            let mut events = Vec::new();
            k.read_keys(&mut events);
            for (c, v) in events {
                if v == 1 || (v == 2 && c != codes::MUTE) {
                    self.key(c)
                }
            }
        }
        if let Some((at, d, m)) = self.pending {
            if at.elapsed() >= Duration::from_millis(90) {
                self.pending = None;
                let before = (self.level, self.muted);
                self.refresh();
                if self.level == before.0 && d != 0 {
                    self.step(d)
                }
                if self.muted == before.1 && m {
                    self.mute(!self.muted);
                }
                return true;
            }
        } else if self
            .last
            .is_some_and(|t| t.elapsed() > Duration::from_secs(4))
        {
            self.refresh();
        }
        false
    }
}

pub fn scale(samples: &mut [i16], gain: &mut f32, percent: u8) {
    let target = f32::from(percent) / 100.;
    let n = samples.len().min(160);
    if n == 0 {
        return;
    }
    let step = (target - *gain) / n as f32;
    for (i, s) in samples.iter_mut().enumerate() {
        if i < n {
            *gain += step
        }
        *s = (f32::from(*s) * *gain).round() as i16;
    }
    *gain = target;
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn local_gain_ramps_to_silence_and_back() {
        let mut gain = 1.;
        let mut data = [10000; 320];
        scale(&mut data, &mut gain, 0);
        assert!(data[0] > 9000 && data[160..].iter().all(|x| *x == 0));
        data.fill(-10000);
        scale(&mut data, &mut gain, 75);
        assert_eq!(data[319], -7500);
    }
}
