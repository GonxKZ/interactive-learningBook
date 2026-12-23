use std::sync::mpsc::sync_channel;
use std::thread;
use std::time::{Duration, Instant};

// region: cita
fn cita(sitio: usize) -> [bool; 3] {
    let (manda, recibe) = sync_channel::<String>(sitio);
    let escritor = thread::spawn(move || {
        [1, 2, 3].map(|n| {
            let antes = Instant::now();
            manda.send(format!("mensaje {n}")).unwrap();
            antes.elapsed() > Duration::from_millis(100)
        })
    });
    for _ in 0..3 {
        thread::sleep(Duration::from_millis(200));
        recibe.recv().unwrap();
    }
    escritor.join().unwrap()
}
// endregion

fn main() {
    for sitio in [0, 1, 3] {
        let espero =
            cita(sitio).map(|si| if si { "espera" } else { "sigue" });
        println!("sitio para {sitio}: {}", espero.join(", "));
    }
}
