fn lo_que_sea<A, B>(a: A) -> B {
    lo_que_sea(a)
}

fn main() {
    println!("compila");
    if std::env::args().count() > 1 {
        let _s: String = lo_que_sea(7);
    }
}
