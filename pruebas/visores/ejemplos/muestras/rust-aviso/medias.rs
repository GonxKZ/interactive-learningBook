fn media(valores: &[f64]) -> f64 {
    let total: f64 = valores.iter().sum();
    let cuenta = valores.len();
    total / valores.len() as f64
}

fn main() {
    let mut datos = vec![2.0, 4.0, 9.0];
    println!("media: {}", media(&datos));
}
