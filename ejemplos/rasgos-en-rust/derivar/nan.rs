fn main() {
    let raro = f64::NAN;
    println!("{} {:?}", raro == raro, 1.0.partial_cmp(&raro));
}
