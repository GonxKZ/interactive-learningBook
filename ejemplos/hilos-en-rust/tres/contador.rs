use std::thread;

fn main() {
    let mut total = 0;
    thread::scope(|ambito| {
        for _ in 0..4 {
            ambito.spawn(|| {
                for _ in 0..1_000_000 {
                    total += 1;
                }
            });
        }
    });
    println!("{total}");
}
