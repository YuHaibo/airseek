//! Page-owned control path for both hardware keys and a paired web client.
use super::*;
use serde_json::{Value, json};

type Outcome<T = ()> = Result<T, &'static str>;
fn index(v: &Value, n: usize) -> Outcome<usize> {
    v.as_u64()
        .filter(|i| *i < n as u64)
        .map(|i| i as usize)
        .ok_or("invalid")
}
fn mode(n: usize) -> ReconMode {
    [ReconMode::Adsb1090, ReconMode::Ais162, ReconMode::Rtl433][n]
}
const RANGES: [f32; 3] = [50., 100., 200.];
const RF: [u32; 2] = [433_920_000, 868_300_000];

impl AirSeekPage {
    pub(super) fn show_web(&mut self, cx: &mut Cx) {
        if self.web.is_none() {
            match remote::Remote::open(self.route.clone(), self.sim_mode) {
                Ok(w) => self.web = Some(w),
                Err(e) => {
                    cx.toast_tone(Tone::Warning, &format!("Wi-Fi: {e}"));
                    return;
                }
            }
        }
        if let Some(w) = &self.web
            && let Ok((addr, pin)) = w.code()
        {
            cx.ask(
                CMD_WEB,
                Dialog::confirm(
                    &format!("http://{addr}"),
                    &format!("PIN {pin}  90s · LAN only"),
                )
                .yes("OK")
                .no("back"),
            );
        }
    }
    pub(super) fn enter_recon(&mut self, cx: &mut Cx, decoder: ReconMode, rf: u32) {
        if self.recon.is_none() {
            self.analyzer_view = false;
            self.stop_engine(cx);
            let mut rec = ReconPage::new(cx.data_dir(), self.use_demo, self.radio.clone());
            rec.mode = decoder;
            rec.rtl433_freq_hz = rf;
            rec.start(cx);
            self.recon = Some(rec);
        } else if let Some(rec) = self.recon.as_mut() {
            if rec.mode == decoder
                && (decoder != ReconMode::Rtl433 || rec.rtl433_freq_hz == rf)
                && rec.snap.running
            {
                return;
            }
            rec.mode = decoder;
            rec.rtl433_freq_hz = rf;
            rec.restart_worker();
        }
        cx.redraw();
    }
    pub(super) fn exit_recon(&mut self, cx: &mut Cx) {
        if let Some(mut rec) = self.recon.take() {
            rec.stop(cx);
            self.start_engine(cx);
            cx.redraw();
        }
    }
    pub(super) fn poll_web(&mut self, cx: &mut Cx) {
        if self.web.as_mut().is_some_and(|w| !w.online()) {
            self.web = None;
            cx.toast("Wi-Fi remote off");
            return;
        }
        for _ in 0..4 {
            let Some(m) = self.web.as_ref().and_then(remote::Remote::next) else {
                break;
            };
            let v = &m.body;
            let a = v["a"].as_str().unwrap_or("state");
            let action = if a == "state" {
                Ok(())
            } else if self.covered {
                Err("busy")
            } else if v["band"].as_u64() != Some(self.band_idx as u64)
                || v["zone"].as_str() != Some(&self.zone_id)
                || v["task"].as_str() != Some(self.task())
            {
                Err("stale")
            } else {
                self.web_action(cx, a, &v["v"])
            };
            if a != "state" && action.is_ok() {
                self.save_settings(cx);
                cx.redraw()
            }
            let result = action.map(|_| self.web_state(v));
            m.answer(result);
        }
    }
    fn task(&self) -> &'static str {
        if self.recon.is_some() {
            "rec"
        } else if self.analyzer_view {
            "spec"
        } else {
            "fm"
        }
    }
    fn web_action(&mut self, cx: &mut Cx, a: &str, v: &Value) -> Outcome {
        let flag = || v.as_bool().ok_or("invalid");
        match a {
            "appVolume" => self.route.set_volume(index(v, 101)? as u8),
            "systemVolume" => {
                if !self.mixer.volume(index(v, 101)? as u8) { return Err("mixer"); }
            }
            "systemMute" => {
                if !self.mixer.mute(flag()?) { return Err("mixer"); }
            }
            "site" => {
                let loc = Receiver::parse(v.as_str().ok_or("invalid")?).ok_or("invalid")?;
                if self.site != Some(loc) {
                    loc.save(&cx.data_dir()).map_err(|_| "save")?;
                    self.site = Some(loc);
                    if let Some(rec) = self.recon.as_mut()
                        && !rec.demo
                    {
                        rec.site = self.site;
                        if rec.mode != ReconMode::Rtl433 {
                            rec.restart_worker()
                        }
                    }
                }
            }
            "keep" => {
                self.keep_awake = flag()?;
                cx.keep_awake(self.keep_awake)
            }
            "resume" => {
                self.exit_recon(cx);
                if self.analyzer_view {
                    self.command(CMD_ANALYZER, Step::Run, cx)
                }
            }
            "startRec" => {
                let decoder = mode(index(&v[0], 3)?);
                let rf = RF[index(&v[1], 2)?];
                self.enter_recon(cx, decoder, rf);
            }
            "range" | "radar" | "rf" => {
                let rec = self.recon.as_mut().ok_or("stale")?;
                match a {
                    "range" => rec.range_km = RANGES[index(v, 3)?],
                    "radar" => rec.radar_view = flag()?,
                    _ if rec.mode == ReconMode::Rtl433 => {
                        let freq = RF[index(v, 2)?];
                        if rec.rtl433_freq_hz != freq {
                            rec.rtl433_freq_hz = freq;
                            rec.restart_worker();
                        }
                    }
                    _ => return Err("stale"),
                }
            }
            "startSpec" => {
                self.exit_recon(cx);
                if !self.analyzer_view {
                    self.command(CMD_ANALYZER, Step::Run, cx)
                }
            }
            "skip" | "clear" | "prune" | "zone" | "new" | "rename" | "delete" | "autoName" => {
                self.modify_zone(a, v)?
            }
            _ if self.recon.is_some() => return Err("resume"),
            "band" => {
                self.switch_to_band(index(v, BANDS.len())?, cx);
                if self.analyzer_view {
                    self.send(EngineCmd::SetAnalyzer(true))
                }
            }
            "mark" | "base" | "delta" | "water" | "max" | "clearSpec" if self.analyzer_view => {
                match a {
                    "mark" => self.marker_bin = index(v, ANALYZER_BINS)?,
                    "water" => self.show_waterfall = flag()?,
                    "max" => self.show_max_hold = flag()?,
                    "delta" if flag()? == self.delta_view => {}
                    _ => self.command(
                        match a {
                            "base" => CMD_SPEC_BASE,
                            "delta" => CMD_SPEC_DELTA,
                            _ => CMD_SPEC_CLEAR,
                        },
                        Step::Run,
                        cx,
                    ),
                }
            }
            "tune" => {
                let b = &BANDS[self.band_idx];
                let f = index(v, b.end_hz as usize + 1)? as u32;
                if f < b.start_hz {
                    return Err("invalid");
                }
                if self.analyzer_view {
                    self.command(CMD_ANALYZER, Step::Run, cx)
                }
                self.freq_hz = b.snap(f, self.current_step_hz());
                self.monitoring = false;
                self.send(EngineCmd::Tune(self.freq_hz));
            }
            "src" => {
                if index(v, 2)? != self.use_demo as usize {
                    self.command(CMD_SOURCE, Step::Run, cx)
                }
            }
            "reconnect" => self.command(CMD_RECONNECT, Step::Run, cx),
            "sql" => {
                let x = index(v, 37)?;
                if x < 2 {
                    return Err("invalid");
                }
                self.squelch_db = x as i32;
                self.send(EngineCmd::SetSquelch(self.squelch_db))
            }
            "step" => {
                self.step_idx = index(v, BANDS[self.band_idx].steps_hz.len())?;
                self.freq_hz = BANDS[self.band_idx].snap(self.freq_hz, self.current_step_hz());
                self.send(EngineCmd::SetStep(self.current_step_hz()))
            }
            "mod" => {
                self.modulation = Modulation::all()[index(v, 3)?];
                self.send(EngineCmd::SetModulation(self.modulation))
            }
            "gain" => {
                self.gain_idx = index(v, GAIN_OPTIONS.len())?;
                self.send(EngineCmd::SetGain(GAIN_OPTIONS[self.gain_idx].0))
            }
            "hang" => {
                self.hang_idx = index(v, HANG_OPTIONS.len())?;
                self.send(EngineCmd::SetHang(HANG_OPTIONS[self.hang_idx].0))
            }
            "voice" => {
                self.voice_filter = flag()?;
                self.send(EngineCmd::SetVoiceFilter(self.voice_filter))
            }
            "style" => {
                self.mon_style_idx = index(v, 3)?;
                self.send(EngineCmd::SetMonitorStyle(self.current_mon_style()))
            }
            "hits" => {
                self.min_hits_idx = index(v, 3)?;
                self.send(EngineCmd::SetMinHits(self.current_min_hits()))
            }
            "auto" => {
                self.auto_skip_const = flag()?;
                self.send(EngineCmd::SetAutoSkipConst(self.auto_skip_const))
            }
            _ if self.analyzer_view => return Err("resume"),
            "monitor" | "hop" => {
                if a == "hop" {
                    self.mon_style_idx = 1;
                    self.send(EngineCmd::SetMonitorStyle(MonitorStyle::HopOnly));
                }
                self.monitoring = a == "hop" || flag()?;
                self.send(EngineCmd::SetMonitoring(self.monitoring));
            }
            "plus" | "minus" => {
                let dir = if a == "plus" { 1 } else { -1 };
                self.freq_hz =
                    BANDS[self.band_idx].step_wrap(self.freq_hz, self.current_step_hz(), dir);
                self.monitoring = false;
                self.send(EngineCmd::Step(dir));
            }
            "prev" | "next" | "skipNow" | "nextActive" => self.command(
                match a {
                    "prev" => CMD_SEEK_DOWN,
                    "next" => CMD_SEEK_UP,
                    "skipNow" => CMD_SKIP,
                    _ => CMD_NEXT,
                },
                Step::Run,
                cx,
            ),
            _ => return Err("invalid"),
        }
        Ok(())
    }
    fn modify_zone(&mut self, a: &str, v: &Value) -> Outcome {
        let zones = self.zones.as_ref().ok_or("busy")?;
        let mut z = zones.lock().map_err(|_| "busy")?;
        if z.active.id != self.zone_id {
            return Err("stale");
        }
        let id = v["id"].as_str().unwrap_or_default();
        let name = v["name"].as_str().unwrap_or_default().trim();
        let band = BANDS[self.band_idx].id;
        if matches!(a, "zone" | "rename" | "delete" | "autoName")
            && (!z.zones.iter().any(|x| x.id == id)
                || id.contains(['/', '\\'])
                || id.contains(".."))
        {
            return Err("stale");
        }
        if matches!(a, "new" | "rename")
            && (name.is_empty() || name.chars().count() > 48 || name.chars().any(char::is_control))
        {
            return Err("invalid");
        }
        match a {
            "skip" => {
                let f = index(v, u32::MAX as usize)? as u32;
                if z.active.get_channel(band, f).is_none() {
                    return Err("stale");
                }
                z.active.toggle_skip(band, f, self.auto_skip_const);
            }
            "zone" => z.switch_zone(id),
            "new" => {
                z.create_zone(Some(name.into()));
            }
            "rename" => z.rename_zone(id, name),
            "delete" if id != z.active.id => {
                z.delete_zone(id);
            }
            "autoName" if id == z.active.id => {
                z.force_auto_name();
            }
            "clear" => z.reset_band_channels(band),
            "prune" => {
                z.active.prune_single_hits(band);
            }
            _ => return Err("invalid"),
        }
        z.save_active();
        self.zone_id = z.active.id.clone();
        self.tel.zone_name = z.active.name.clone();
        drop(z);
        self.refresh_context();
        self.send(EngineCmd::ZoneChanged);
        Ok(())
    }

    fn web_state(&self, v: &Value) -> Value {
        let t = &self.tel;
        let page = v["page"].as_u64().unwrap_or(0);
        let mut data = json!({
            "appVolume":self.route.volume(),"systemVolume":self.mixer.level,"systemMute":self.mixer.muted,
            "task":self.task(),"band":self.band_idx,"hz":self.freq_hz,"step":self.step_idx,
            "mod":self.modulation as usize,"sql":self.squelch_db,"gain":self.gain_idx,
            "hang":self.hang_idx,"voice":self.voice_filter,"auto":self.auto_skip_const,
            "keep":self.keep_awake,"src":self.use_demo as usize,"style":self.mon_style_idx,
            "hits":self.min_hits_idx,"listen":self.monitoring,"zoneId":self.zone_id,
            "site":self.site.map(Receiver::coordinates).unwrap_or_default(),
            "tuner":t.tuner_name,"rx":format!("{:?}",t.mode),"open":t.squelch_open,
            "snr":t.snr_db.round(),"noise":t.noise_db.round(),"rssi":t.rssi_db.round(),
            "tone":t.ctcss_hz,"speech":t.voice_active,"label":t.station_label,
            "sweeps":t.total_sweeps,"active":t.active_count,"learned":t.learned_count,"skipped":t.skip_count,
            "playing":self.route.playing(),"now":monitor::unix_now()
        });
        if page == 0 && self.task() == "fm" {
            data["bars"] = json!(t.spectrum.as_slice())
        }
        if self.analyzer_view {
            let mut analyzer = json!({"mark":self.marker_bin,"peak":t.band_peak_bin,"water":self.show_waterfall,"max":self.show_max_hold,
            "base":if self.baseline_db.is_some(){3}else if self.baseline_left>0{4-self.baseline_left}else{0},
            "delta":self.delta_view,"sweep":t.band_sweep_seq});
            if page == 2 && !self.waterfall.is_empty() {
                analyzer["live"] = json!(t.band_spec_db.as_slice());
                analyzer["hold"] = json!(t.band_max_db.as_slice());
                analyzer["floor"] = json!(t.band_noise_db);
                analyzer["ref"] = json!(self.baseline_db.as_ref().map(|b| b.as_slice()));
                if self.show_waterfall && v["sweep"].as_u64() != Some(t.band_sweep_seq as u64) {
                    analyzer["rows"] = json!(
                        self.waterfall
                            .iter()
                            .map(|r| r.as_slice())
                            .collect::<Vec<_>>()
                    );
                }
            }
            data["analyzer"] = analyzer;
        }
        if let Some(rec) = &self.recon {
            let snap = &rec.snap;
            data["decoder"] = json!(rec.mode as usize);
            data["radar"] = json!(rec.radar_view);
            data["range"] = json!(RANGES.iter().position(|x| *x == rec.range_km).unwrap_or(1));
            data["rf"] = json!((snap.rtl433_freq_hz == RF[1]) as usize);
            data["running"] = json!(snap.running);
            data["frames"] = json!(snap.frames_rx);
            data["starting"] = json!(snap.seq == 0);
            data["tpms"] = json!(snap.tpms_count);
            data["center"] = json!(rec.site.map(Receiver::coordinates).unwrap_or_default());
            if page == 3 {
                data["targets"] = match rec.mode {
                    ReconMode::Adsb1090 => json!(snap.aircraft),
                    ReconMode::Ais162 => json!(snap.vessels),
                    ReconMode::Rtl433 => json!(snap.devices),
                };
            }
        }
        if v["lists"] == true
            && let Some(z) = self.zones.as_ref()
            && let Ok(z) = z.lock()
        {
            let all = z
                .active
                .sorted_channels(BANDS[self.band_idx].id, self.auto_skip_const);
            let selected=all.iter().take(if page==1{all.len()}else{12}).map(|c|json!({
            "f":c.freq_hz,"p":c.peak_snr.round(),"h":c.hits,"skip":c.skip_state==SkipState::Skipped,
            "force":c.skip_state==SkipState::ForceKeep,"c":c.constant,"label":c.label,"seen":c.last_seen
        })).collect::<Vec<_>>();
            data["channels"] = Value::Array(selected);
            data["zones"] = Value::Array(
                z.zones
                    .iter()
                    .map(|z| json!({"id":z.id,"name":z.name}))
                    .collect(),
            );
        }
        data
    }
}
