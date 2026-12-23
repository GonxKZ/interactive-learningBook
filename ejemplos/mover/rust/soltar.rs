// region: ficha
struct Ficha(&'static str);

impl Drop for Ficha {
    fn drop(&mut self) {
        println!("se suelta {}", self.0);
    }
}

fn main() {
    let a = Ficha("la memoria");
    let b = a;
    println!("la tiene b: {}", b.0);
}
// endregion
