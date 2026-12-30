struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("se destruye {}", self.0);
    }
}

fn salir(como: &str) {
    let _a = Aviso("a");
    match como {
        "panico" => panic!("no se puede seguir"),
        _ => std::process::exit(3),
    }
}

fn main() {
    let como = std::env::args().nth(1).unwrap_or_default();
    let _b = Aviso("b");
    salir(&como);
}
