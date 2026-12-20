//! Short-lived Wi-Fi control. Socket threads never touch the radio or the SDK.
//! Only the owner page consumes the bounded mailbox. PCM never waits on I/O.
use serde_json::{Value, json};
use std::{
    fs::File,
    io::{self, Read, Write},
    net::{IpAddr, Ipv4Addr, SocketAddr, TcpListener, TcpStream},
    process::Command,
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, AtomicUsize, Ordering},
        mpsc::{self, SyncSender},
    },
    thread,
    time::{Duration, Instant},
};

const PORT: u16 = 8765;
const LEASE: Duration = Duration::from_secs(3);
const PAIR_TTL: Duration = Duration::from_secs(90);
const IDLE: Duration = Duration::from_secs(90);
const MAX_CLIENTS: usize = 8;
const HTML: &str = include_str!("../web/index.html");
const SCRIPT: &str = include_str!("../web/app.js");
const STYLE: &str = include_str!("../web/style.css");

fn random() -> io::Result<u128> {
    let mut b = [0; 16];
    File::open("/dev/urandom")?.read_exact(&mut b)?;
    Ok(u128::from_le_bytes(b))
}

fn wifi() -> io::Result<Ipv4Addr> {
    let cmd = Command::new("ip")
        .args([
            "-4", "-o", "addr", "show", "dev", "wlan0", "scope", "global",
        ])
        .output()?;
    String::from_utf8_lossy(&cmd.stdout)
        .split_whitespace()
        .find_map(|s| s.split_once('/')?.0.parse::<Ipv4Addr>().ok())
        .filter(|ip| ip.is_private() || ip.is_link_local())
        .ok_or_else(|| io::Error::other("No private Wi-Fi address"))
}

struct Stream {
    id: String,
    tx: SyncSender<(u32, Vec<i16>)>,
    last: Instant,
    playing: bool,
    clock: u64,
}
#[derive(Default)]
struct Audio {
    volume: std::sync::atomic::AtomicU8,
    active: AtomicBool,
    stream: Mutex<Option<Stream>>,
}
#[derive(Default, Clone)]
pub struct Route(Arc<Audio>);

impl Route {
    pub fn volume(&self) -> u8 {
        self.0.volume.load(Ordering::Relaxed)
    }
    pub fn set_volume(&self, n: u8) {
        self.0.volume.store(n.min(100), Ordering::Relaxed);
    }
    // One atomic load when unused. The existing paplay process stays warm.
    pub fn send(&self, freq: u32, samples: &[i16]) -> bool {
        if !self.0.active.load(Ordering::Acquire) {
            return false;
        }
        let mut guard = self.0.stream.lock().unwrap();
        if let Some(s) = guard.as_ref()
            && s.last.elapsed() < LEASE
            && s.tx.try_send((freq, samples.to_vec())).is_ok()
        {
            return s.playing;
        }
        self.0.active.store(false, Ordering::Release);
        *guard = None;
        false
    }
    pub fn local(&self) {
        self.release(None)
    }
    fn release(&self, id: Option<&str>) {
        let mut guard = self.0.stream.lock().unwrap();
        if id.is_none_or(|v| guard.as_ref().is_some_and(|s| s.id == v)) {
            *guard = None;
            self.0.active.store(false, Ordering::Release);
        }
    }
    pub fn playing(&self) -> bool {
        self.0.active.load(Ordering::Acquire)
            && self
                .0
                .stream
                .lock()
                .unwrap()
                .as_ref()
                .is_some_and(|s| s.playing && s.last.elapsed() < LEASE)
    }
    fn pulse(&self, id: &str, clock: u64) -> bool {
        let mut g = self.0.stream.lock().unwrap();
        if let Some(s) = g.as_mut()
            && s.id == id
            && s.last.elapsed() < LEASE
        {
            if clock > s.clock {
                s.clock = clock;
                s.playing = true;
                s.last = Instant::now();
            }
            return true;
        }
        false
    }
    fn start(&self, id: String) -> Option<mpsc::Receiver<(u32, Vec<i16>)>> {
        let mut g = self.0.stream.lock().unwrap();
        if g.as_ref().is_some_and(|s| s.last.elapsed() < LEASE) {
            return None;
        }
        let (tx, rx) = mpsc::sync_channel(10);
        *g = Some(Stream {
            id,
            tx,
            last: Instant::now(),
            playing: false,
            clock: 0,
        });
        self.0.active.store(true, Ordering::Release);
        Some(rx)
    }
}

struct Access {
    pin: String,
    issued: Instant,
    attempts: u8,
    key: String,
    peer: Option<IpAddr>,
    touched: Instant,
}
impl Access {
    fn issue(&mut self) -> io::Result<String> {
        self.pin = format!("{:06}", random()? % 1_000_000);
        self.attempts = 0;
        self.issued = Instant::now();
        Ok(self.pin.clone())
    }
    fn pair(&mut self, ip: IpAddr, pin: &str) -> Option<String> {
        if self.pin.is_empty() || self.issued.elapsed() >= PAIR_TTL || self.attempts >= 5 {
            return None;
        }
        self.attempts += 1;
        if pin != self.pin {
            return None;
        }
        self.pin.clear();
        self.key = format!("{:032x}", random().ok()?);
        self.peer = Some(ip);
        self.touched = Instant::now();
        Some(self.key.clone())
    }
    fn valid(&self, ip: IpAddr, key: &str) -> bool {
        !key.is_empty() && self.peer == Some(ip) && self.key == key && self.touched.elapsed() < IDLE
    }
}
struct Shared {
    acl: Mutex<Access>,
    route: Route,
    enabled: AtomicBool,
    count: AtomicUsize,
    addr: SocketAddr,
    tx: SyncSender<Message>,
}
pub struct Message {
    pub body: Value,
    key: String,
    peer: IpAddr,
    until: Instant,
    reply: SyncSender<Result<Value, &'static str>>,
}
impl Message {
    pub fn answer(self, result: Result<Value, &'static str>) {
        let _ = self.reply.try_send(result);
    }
}
pub struct Remote {
    shared: Arc<Shared>,
    rx: mpsc::Receiver<Message>,
    handle: Option<thread::JoinHandle<()>>,
    checked: Instant,
}
impl Remote {
    pub fn open(route: Route, loopback: bool) -> io::Result<Self> {
        Self::bind(
            route,
            SocketAddr::from((
                if loopback {
                    Ipv4Addr::LOCALHOST
                } else {
                    wifi()?
                },
                PORT,
            )),
        )
    }
    fn bind(route: Route, addr: SocketAddr) -> io::Result<Self> {
        let listener = TcpListener::bind(addr)?;
        // The WLAN address may disappear before shutdown. Never rely on being
        // able to connect to it to wake a blocked accept().
        listener.set_nonblocking(true)?;
        let addr = listener.local_addr()?;
        let (tx, rx) = mpsc::sync_channel(8);
        let shared = Arc::new(Shared {
            acl: Mutex::new(Access {
                pin: String::new(),
                issued: Instant::now(),
                attempts: 0,
                key: String::new(),
                peer: None,
                touched: Instant::now(),
            }),
            route,
            enabled: AtomicBool::new(true),
            count: AtomicUsize::new(0),
            addr,
            tx,
        });
        let weak = Arc::downgrade(&shared);
        let handle = thread::Builder::new().name("wifi".into()).spawn(move || {
            for stream in listener.incoming() {
                let Some(h) = weak.upgrade() else { break };
                if !h.enabled.load(Ordering::Acquire) {
                    break;
                }
                let Ok(stream) = stream else {
                    thread::park_timeout(Duration::from_millis(120));
                    continue;
                };
                if stream.set_nonblocking(false).is_err() {
                    continue;
                }
                if h.count.load(Ordering::Relaxed) >= MAX_CLIENTS {
                    continue;
                }
                h.count.fetch_add(1, Ordering::Relaxed);
                let client = h.clone();
                if thread::Builder::new()
                    .name("web".into())
                    .stack_size(512 * 1024)
                    .spawn(move || {
                        let _ = serve(stream, &client);
                        client.count.fetch_sub(1, Ordering::Relaxed);
                    })
                    .is_err()
                {
                    h.count.fetch_sub(1, Ordering::Relaxed);
                }
            }
        })?;
        Ok(Self {
            shared,
            rx,
            handle: Some(handle),
            checked: Instant::now(),
        })
    }
    pub fn code(&self) -> io::Result<(String, String)> {
        let pin = self.shared.acl.lock().unwrap().issue()?;
        Ok((self.shared.addr.to_string(), pin))
    }
    pub fn online(&mut self) -> bool {
        if self.checked.elapsed() < Duration::from_secs(10) {
            return true;
        }
        self.checked = Instant::now();
        let acl = self.shared.acl.lock().unwrap();
        if acl.issued.elapsed() > Duration::from_secs(300)
            && acl.touched.elapsed() > Duration::from_secs(300)
        {
            return false;
        }
        drop(acl);
        self.shared.addr.ip().is_loopback() || wifi().is_ok_and(|a| a == self.shared.addr.ip())
    }
    pub fn next(&self) -> Option<Message> {
        while let Ok(m) = self.rx.try_recv() {
            if Instant::now() < m.until && self.shared.acl.lock().unwrap().valid(m.peer, &m.key) {
                return Some(m);
            }
        }
        None
    }
}
impl Drop for Remote {
    fn drop(&mut self) {
        self.shared.enabled.store(false, Ordering::Release);
        self.shared.acl.lock().unwrap().key.clear();
        self.shared.route.local();
        if let Some(h) = self.handle.take() {
            h.thread().unpark();
            let _ = h.join();
        }
    }
}

fn response(s: &mut TcpStream, status: u16, kind: &str, bytes: &[u8]) -> io::Result<()> {
    let head = format!(
        "HTTP/1.1 {status} Response\r\nContent-Length: {}\r\nContent-Type: {kind}; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'\r\nReferrer-Policy: no-referrer\r\n\r\n",
        bytes.len()
    );
    s.write_all(head.as_bytes())?;
    s.write_all(bytes)
}
fn data(s: &mut TcpStream, status: u16, value: Value) -> io::Result<()> {
    response(s, status, "application/json", value.to_string().as_bytes())
}
fn stream_pcm(
    s: &mut TcpStream,
    h: &Shared,
    id: &str,
    rx: mpsc::Receiver<(u32, Vec<i16>)>,
) -> io::Result<()> {
    write!(
        s,
        "HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n"
    )?;
    let mut buffer = Vec::with_capacity(2048);
    loop {
        let (freq, block) = match rx.recv_timeout(Duration::from_millis(400)) {
            Ok(frame) => frame,
            Err(mpsc::RecvTimeoutError::Timeout) => (0, Vec::new()),
            Err(_) => break,
        };
        if !h.enabled.load(Ordering::Acquire) || !h.route.pulse(id, 0) {
            break;
        }
        buffer.clear();
        // Each record has a little-endian u32 Hz, u16 sample count and mono PCM16.
        // Zero samples keep the stream alive during scanning, independently of HTTP chunk boundaries.
        write!(buffer, "{:x}\r\n", 6 + block.len() * 2)?;
        buffer.extend(freq.to_le_bytes());
        buffer.extend((block.len() as u16).to_le_bytes());
        for sample in block {
            buffer.extend(sample.to_le_bytes())
        }
        buffer.extend(b"\r\n");
        s.write_all(&buffer)?;
    }
    s.write_all(b"0\r\n\r\n")
}
fn serve(mut s: TcpStream, h: &Shared) -> io::Result<()> {
    let peer = s.peer_addr()?.ip();
    let host = h.addr.to_string();
    let origin = format!("http://{host}");
    s.set_read_timeout(Some(Duration::from_secs(4)))?;
    s.set_write_timeout(Some(Duration::from_secs(1)))?;
    s.set_nodelay(true)?;
    let mut buf = [0u8; 10240];
    while h.enabled.load(Ordering::Acquire) {
        let mut n = 0;
        let start = Instant::now();
        let mut headers = [httparse::EMPTY_HEADER; 48];
        let mut req = httparse::Request::new(&mut headers);
        let offset = loop {
            let k = s.read(&mut buf[n..8192])?;
            if k == 0 || start.elapsed() > Duration::from_secs(5) {
                return Ok(());
            }
            n += k;
            let mut scratch = [httparse::EMPTY_HEADER; 48];
            match httparse::Request::new(&mut scratch).parse(&buf[..n]) {
                Ok(httparse::Status::Complete(off)) => break off,
                Ok(httparse::Status::Partial) if n < 8192 => continue,
                _ => return Ok(()),
            }
        };
        let (raw, body) = buf.split_at_mut(offset);
        if req.parse(raw).is_err() {
            return Ok(());
        }
        let header = |name: &str| {
            req.headers
                .iter()
                .find(|p| p.name.eq_ignore_ascii_case(name))
                .map(|p| p.value)
        };
        if header("Host") != Some(host.as_bytes())
            || header("Transfer-Encoding").is_some()
            || req
                .headers
                .iter()
                .filter(|p| p.name.eq_ignore_ascii_case("Content-Length"))
                .count()
                > 1
        {
            return data(&mut s, 403, json!(null));
        }
        let len = std::str::from_utf8(header("Content-Length").unwrap_or(b"0"))
            .ok()
            .and_then(|v| v.parse::<usize>().ok())
            .unwrap_or(usize::MAX);
        if len > 2048 || n - offset > len {
            return data(&mut s, 400, json!(null));
        }
        s.read_exact(&mut body[n - offset..len])?;
        if !h.enabled.load(Ordering::Acquire) {
            return Ok(());
        }
        let path = req.path.unwrap_or_default();
        if req.method == Some("GET") && len == 0 {
            let (mime, asset) = match path {
                "/" => ("text/html", HTML),
                "/app.js" => ("text/javascript", SCRIPT),
                "/style.css" => ("text/css", STYLE),
                _ => return response(&mut s, 404, "text/plain", b""),
            };
            response(&mut s, 200, mime, asset.as_bytes())?;
            continue;
        }
        if req.method != Some("POST")
            || header("Origin") != Some(origin.as_bytes())
            || header("Content-Type") != Some(b"application/json")
        {
            return data(&mut s, 403, json!(null));
        }
        let Ok(v) = serde_json::from_slice::<Value>(&body[..len]) else {
            return data(&mut s, 400, json!(null));
        };
        let mut auth = h.acl.lock().unwrap();
        if path == "/pair" {
            let result = auth.pair(peer, v["pin"].as_str().unwrap_or_default());
            if result.is_some() {
                h.route.local()
            }
            drop(auth);
            data(
                &mut s,
                if result.is_some() { 200 } else { 403 },
                json!({"key":result}),
            )?;
            continue;
        }
        let key = std::str::from_utf8(header("X-AirSeek").unwrap_or_default()).unwrap_or_default();
        if !auth.valid(peer, key) {
            drop(auth);
            return data(&mut s, 401, json!(null));
        }
        auth.touched = Instant::now();
        let id = v["stream"].as_str().unwrap_or_default();
        match path {
            "/audio" if (12..=64).contains(&id.len()) => {
                let rx = h.route.start(id.to_string());
                drop(auth);
                let Some(rx) = rx else {
                    return data(&mut s, 409, json!(null));
                };
                let result = stream_pcm(&mut s, h, id, rx);
                h.route.release(Some(id));
                return result;
            }
            "/release" | "/logout" => {
                if path == "/logout" {
                    auth.key.clear();
                    h.route.local()
                } else {
                    h.route.release(Some(id))
                }
                drop(auth);
                data(&mut s, 200, json!({}))?;
            }
            "/api" => {
                if !id.is_empty() {
                    h.route.pulse(id, v["clock"].as_u64().unwrap_or(0));
                }
                drop(auth);
                let (reply, rx) = mpsc::sync_channel(1);
                let msg = Message {
                    body: v,
                    key: key.to_string(),
                    peer,
                    until: Instant::now() + Duration::from_secs(2),
                    reply,
                };
                if h.tx.try_send(msg).is_err() {
                    return data(&mut s, 429, json!(null));
                }
                match rx.recv_timeout(Duration::from_secs(6)) {
                    Ok(Ok(state)) if h.acl.lock().unwrap().valid(peer, key) => {
                        data(&mut s, 200, state)?
                    }
                    Ok(Err(reason)) => data(&mut s, 409, json!({"error":reason}))?,
                    _ => return data(&mut s, 503, json!(null)),
                }
            }
            _ => return data(&mut s, 404, json!(null)),
        }
        if header("Connection") == Some(b"close") {
            break;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn server() -> Remote {
        Remote::bind(Route::default(), "127.0.0.1:0".parse().unwrap()).unwrap()
    }
    #[test]
    fn code_is_time_limited_single_use_and_bound_to_client() {
        let r = server();
        let ip = IpAddr::V4(Ipv4Addr::LOCALHOST);
        let mut a = r.shared.acl.lock().unwrap();
        let pin = a.issue().unwrap();
        for _ in 0..5 {
            assert!(a.pair(ip, "x").is_none())
        }
        assert!(a.pair(ip, &pin).is_none());
        let pin = a.issue().unwrap();
        a.issued -= PAIR_TTL;
        assert!(a.pair(ip, &pin).is_none());
        let pin = a.issue().unwrap();
        let k = a.pair(ip, &pin).unwrap();
        assert!(a.valid(ip, &k));
        assert!(a.pair(ip, &pin).is_none());
        assert!(!a.valid(IpAddr::V4(Ipv4Addr::UNSPECIFIED), &k));
        let pin = a.issue().unwrap();
        let k2 = a.pair(ip, &pin).unwrap();
        assert!(!a.valid(ip, &k));
        a.touched -= IDLE;
        assert!(!a.valid(ip, &k2));
    }

    #[test]
    fn no_handoff_before_progress_and_stale_release_cannot_stop_new_stream() {
        let route = Route::default();
        let first = route.start("first".into()).unwrap();
        assert!(!route.send(91_800_000, &[42]));
        assert_eq!(first.try_recv().unwrap(), (91_800_000, vec![42]));
        assert!(!route.playing());
        assert!(route.pulse("first", 20));
        assert!(route.send(91_800_000, &[43]));
        assert!(route.start("duplicate".into()).is_none());
        route.local();
        let _rx = route.start("second".into()).unwrap();
        route.release(Some("first"));
        assert!(!route.pulse("first", 30));
        assert!(route.pulse("second", 40));
        assert!(route.playing());
        route.0.stream.lock().unwrap().as_mut().unwrap().last -= LEASE;
        assert!(!route.pulse("second", 60));
        assert!(!route.send(0, &[1]));
        assert!(!route.playing());
    }
    #[test]
    fn slow_browser_falls_back_instead_of_blocking_dsp() {
        let route = Route::default();
        let _rx = route.start("slow".into()).unwrap();
        route.pulse("slow", 1);
        for _ in 0..10 {
            assert!(route.send(0, &[1]));
        }
        assert!(!route.send(0, &[1]));
        assert!(!route.playing());
    }
    #[test]
    fn api_rejects_cross_site_and_unpaired_clients() {
        let r = server();
        let (addr, _) = r.code().unwrap();
        for (origin, expect) in [("other".to_string(), 403), (addr.clone(), 401)] {
            let mut s = TcpStream::connect(&addr).unwrap();
            s.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
            write!(s,"POST /api HTTP/1.1\r\nHost: {addr}\r\nOrigin: http://{origin}\r\nContent-Type: application/json\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{{}}").unwrap();
            let mut head = [0u8; 12];
            s.read_exact(&mut head).unwrap();
            assert_eq!(
                std::str::from_utf8(&head).unwrap(),
                format!("HTTP/1.1 {expect}")
            );
        }
        assert!(r.next().is_none());
    }
}
