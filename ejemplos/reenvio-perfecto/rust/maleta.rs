struct Maleta;

fn mirar(_maleta: &Maleta) {
    println!("se mira");
}

fn facturar(_maleta: Maleta) {
    println!("se factura");
}

fn mostrador<T>(cosa: T, hacer: impl Fn(T)) {
    hacer(cosa);
}

fn main() {
    let mia = Maleta;
    mostrador(&mia, mirar);
    mostrador(mia, facturar);
}
