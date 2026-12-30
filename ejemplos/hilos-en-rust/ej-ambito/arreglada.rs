use std::thread;

fn la_mas_larga<'a>(palabras: &[&'a str]) -> &'a str {
    palabras.iter().copied().max_by_key(|palabra| palabra.len()).unwrap_or("")
}

fn main() {
    let palabras = vec!["sol", "luna", "mar", "estrella", "pan", "chocolate"];
    let larga = thread::scope(|ambito| {
        let hilos: Vec<_> =
            palabras.chunks(3).map(|trozo| ambito.spawn(move || la_mas_larga(trozo))).collect();
        let candidatas: Vec<_> = hilos.into_iter().map(|hilo| hilo.join().unwrap()).collect();
        la_mas_larga(&candidatas)
    });
    println!("{larga}");
}
