// region: puerta
struct Puerta(&'static str);

impl Drop for Puerta {
    fn drop(&mut self) {
        println!("cierra {}", self.0);
    }
}

fn trabajar() -> Result<(), String> {
    let _a = Puerta("a");
    let _b = Puerta("b");
    let _ = Puerta("sin nombre");
    Err("fallo dentro".to_string())?;
    println!("aquí no se llega");
    Ok(())
}

fn main() {
    if let Err(e) = trabajar() {
        println!("devuelto: {e}");
    }
    std::mem::forget(Puerta("olvidada"));
}
// endregion
