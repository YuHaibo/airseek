//! Receiver reference shared by ADS-B, AIS and the radar display.
use std::{fs, io, path::Path};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Receiver {
    pub lat: f64,
    pub lon: f64,
}

impl Receiver {
    pub const DEMO: Self = Self {
        lat: 51.2194,
        lon: 4.4025,
    };

    pub fn parse(input: &str) -> Option<Self> {
        let input = input.trim();
        let (lat, lon) = input.split_once(',').or_else(|| input.split_once(' '))?;
        let lat = lat.trim().parse().ok()?;
        let lon = lon.trim().parse().ok()?;
        ((-90.0..=90.0).contains(&lat) && (-180.0..=180.0).contains(&lon))
            .then_some(Self { lat, lon })
    }

    pub fn load(dir: &Path) -> Option<Self> {
        Self::parse(&fs::read_to_string(dir.join("receiver.txt")).ok()?)
    }

    pub fn save(self, dir: &Path) -> io::Result<()> {
        let tmp = dir.join("receiver.txt.tmp");
        fs::write(&tmp, self.coordinates())?;
        fs::rename(tmp, dir.join("receiver.txt"))
    }

    pub fn coordinates(self) -> String {
        format!("{},{}", self.lat, self.lon)
    }

    pub fn distance(self, lat: f64, lon: f64) -> f64 {
        let dp = (lat - self.lat).to_radians();
        let dl = (lon - self.lon).to_radians();
        let a = (dp * 0.5).sin().powi(2)
            + self.lat.to_radians().cos() * lat.to_radians().cos() * (dl * 0.5).sin().powi(2);
        12742.0 * a.sqrt().min(1.0).asin()
    }

    // East and north components, with great-circle range and initial bearing.
    pub fn radar(self, lat: f64, lon: f64, range: f64) -> Option<(f64, f64)> {
        let d = self.distance(lat, lon);
        if d > range {
            return None;
        }
        let dl = (lon - self.lon).to_radians();
        let (s, c) = self.lat.to_radians().sin_cos();
        let (st, ct) = lat.to_radians().sin_cos();
        let bearing = (dl.sin() * ct).atan2(c * st - s * ct * dl.cos());
        Some((d * bearing.sin(), d * bearing.cos()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validate_location() {
        for bad in ["", "30", "30,120,0", "91,0", "0,-181", "NaN,0", "1,inf"] {
            assert!(Receiver::parse(bad).is_none());
        }
        let site = Receiver::parse(" -30.2, 120.15\n").unwrap();
        assert_eq!(Receiver::parse(&site.coordinates()), Some(site));
    }

    #[test]
    fn saved_site_survives_restart_and_invalid_files_are_ignored() {
        let dir = std::env::temp_dir().join(format!("airseek-site-{}", std::process::id()));
        fs::create_dir(&dir).unwrap();
        assert_eq!(Receiver::load(&dir), None);
        fs::write(dir.join("receiver.txt"), "bad").unwrap();
        assert_eq!(Receiver::load(&dir), None);
        let site = Receiver::parse("30.27 120.15").unwrap();
        site.save(&dir).unwrap();
        assert_eq!(Receiver::load(&dir), Some(site));
        fs::remove_file(dir.join("receiver.txt")).unwrap();
        fs::remove_dir(dir).unwrap();
    }

    #[test]
    fn radar_wraps_longitude_and_clips_to_circle() {
        let site = Receiver::parse("0,179.9").unwrap();
        let (east, north) = site.radar(0.0, -179.9, 50.0).unwrap();
        assert!((east - 22.24).abs() < 0.01 && north.abs() < 0.01);
        assert!(site.radar(0.4, -179.7, 50.0).is_none());
    }
}
