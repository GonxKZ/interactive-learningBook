fn main() {
    let turnos = [8, 14, 22];
    for i in 0..=turnos.len() {
        println!("turno {i}: {} h", turnos[i]);
    }
}
