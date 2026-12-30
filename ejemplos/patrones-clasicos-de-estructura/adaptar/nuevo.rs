use std::fmt;
use std::time::Duration;

// region: nuevo
struct Jugado(Duration);

impl fmt::Display for Jugado {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let s = self.0.as_secs();
        write!(f, "{:02}:{:02}", s / 60, s % 60)
    }
}
// endregion

fn main() {
    println!("has jugado {}", Jugado(Duration::from_secs(125)));
    println!(
        "Duration ocupa {} bytes y Jugado, {}",
        size_of::<Duration>(),
        size_of::<Jugado>()
    );
}
