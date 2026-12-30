struct Metros(f64);

impl From<Metros> for f64 {
    fn from(metros: Metros) -> f64 {
        metros.0
    }
}

fn main() {
    let largo: f64 = Metros(2.5).into();
    println!("{largo}");
}
