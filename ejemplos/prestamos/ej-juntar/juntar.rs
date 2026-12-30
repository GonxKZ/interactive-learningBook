fn main() {
    let elegir_la_segunda = std::env::args().count() > 1;
    let primera = 7;
    let mut segunda = 8;

    let mut elegida = &primera;
    let otra = &segunda;
    if elegir_la_segunda {
        elegida = otra;
    } else {
        segunda += 1;
    }
    println!("{elegida}");
}
