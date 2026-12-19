//! Mode S extended squitter detector for unsigned 8-bit I/Q at 2 MS/s.
//! One sample per half-bit, 8 us preamble followed by 112 pulse-position bits.
//! The existing decoder validates the frame CRC before updating any aircraft.
//! https://mode-s.org/1090mhz/content/introduction.html

const PREAMBLE: usize = 16;
const FRAME: usize = PREAMBLE + 112 * 2;

#[derive(Default)]
pub struct Detector {
    power: Vec<u16>,
}

impl Detector {
    // The radio delivers whole I/Q pairs. Retain all incomplete frame starts
    // across reads, including the case where the preamble itself is split.
    pub fn push(&mut self, iq: &[u8], mut frame: impl FnMut([u8; 14])) {
        debug_assert_eq!(iq.len() % 2, 0);
        self.power.extend(iq.as_chunks::<2>().0.iter().map(|pair| {
            let i = i32::from(pair[0]) - 128;
            let q = i32::from(pair[1]) - 128;
            (i * i + q * q) as u16
        }));
        for p in self.power.windows(FRAME) {
            // The four preamble pulses occupy half-bit slots 0, 2, 7 and 9.
            if p[0] <= p[1] || p[2] <= p[3] || p[7] <= p[6] || p[9] <= p[10] {
                continue;
            }
            let peak = u32::from(p[0]) + u32::from(p[2]) + u32::from(p[7]) + u32::from(p[9]);
            let floor = u32::from(p[4]) + u32::from(p[5]) + u32::from(p[12]) + u32::from(p[14]);
            if peak < 3 * floor + 32 {
                continue;
            }
            let mut raw = [0u8; 14];
            for (byte, bits) in raw.iter_mut().zip(p[PREAMBLE..].as_chunks::<16>().0) {
                for pair in bits.as_chunks::<2>().0 {
                    *byte = (*byte << 1) | u8::from(pair[0] > pair[1]);
                }
            }
            if matches!(raw[0] >> 3, 17 | 18) {
                frame(raw);
            }
        }
        let consumed = self.power.len().saturating_sub(FRAME - 1);
        self.power.drain(..consumed);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_extended_squitter_across_every_possible_split() {
        let raw = [
            0x8d, 0x48, 0x40, 0xd6, 0x20, 0x2c, 0xc3, 0x71, 0xc3, 0x2c, 0xe0, 0x57, 0x60, 0x98,
        ];
        let mut samples = vec![128; 50];
        for slot in 0..FRAME {
            let pulse = if slot < PREAMBLE {
                matches!(slot, 0 | 2 | 7 | 9)
            } else {
                let bit = (slot - PREAMBLE) / 2;
                let one = raw[bit / 8] & (128 >> (bit % 8)) != 0;
                one == (slot % 2 == 0)
            };
            let noise = (slot % 5) as u8;
            samples.extend(if pulse {
                [163 + noise, 90]
            } else {
                [126 + noise, 129]
            });
        }
        samples.extend([128; 80]);
        for split in (0..samples.len()).step_by(2) {
            let mut d = Detector::default();
            let mut got = Vec::new();
            d.push(&samples[..split], |v| got.push(v));
            d.push(&samples[split..], |v| got.push(v));
            assert_eq!(got, [raw], "split at {split}");
        }
    }
}
