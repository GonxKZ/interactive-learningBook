struct Canal {
    numero: i32,
}

impl Drop for Canal {
    fn drop(&mut self) {
        println!("cierra el {}", self.numero);
    }
}

fn pasar(canal: Canal) -> Canal {
    canal
}

fn main() {
    let a = Canal { numero: 3 };
    let b = pasar(a);
    println!("b tiene el {}", b.numero);
}
