use std::thread;

static PARTE: [u32; 2] = [0, 0]; // sin atómicos ni mutex

fn main() {
    thread::scope(|hilos| {
        hilos.spawn(|| PARTE[0] = 10);
        hilos.spawn(|| PARTE[1] = 20);
    });
    println!("{}", PARTE[0] + PARTE[1]);
}
