struct Reserva(u32);

impl Reserva {
    fn confirmar(self) {
        println!("mesa {} confirmada", self.0);
    }
}

fn main() {
    let una = Reserva(4);
    let otra = Reserva(9);
    una.confirmar();
    println!("la {} se ha quedado sin confirmar", otra.0);
}
