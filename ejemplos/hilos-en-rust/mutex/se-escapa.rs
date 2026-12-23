use std::sync::Mutex;

fn main() {
    let notas = Mutex::new(vec![7, 8, 9]);
    let primera = {
        let dentro = notas.lock().unwrap();
        &dentro[0]
    };
    println!("{primera}");
}
