#[derive(Clone, Copy)]
struct Descriptor {
    numero: i32,
}

impl Drop for Descriptor {
    fn drop(&mut self) {
        println!("se cierra el {}", self.numero);
    }
}

fn main() {
    let a = Descriptor { numero: 3 };
    let b = a;
    println!("{}", a.numero + b.numero);
}
