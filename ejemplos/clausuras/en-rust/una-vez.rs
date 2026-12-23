fn dos_veces(f: impl Fn()) {
    f();
    f();
}

fn main() {
    let caja = vec![3, -1, 4];
    dos_veces(move || drop(caja));
}
