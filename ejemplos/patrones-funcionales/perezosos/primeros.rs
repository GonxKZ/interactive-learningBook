use std::cell::Cell;

fn segundos(texto: &str) -> Option<u32> {
    let mut partes = texto.split(':').map(|p| p.parse::<u32>().ok());
    Some(partes.next()?? * 3600 + partes.next()?? * 60 + partes.next()??)
}

fn main() {
    // Cien mil líneas, con marcas de dos horas y media a cinco.
    let lineas: Vec<String> = (0..100_000u32)
        .map(|i| 9000 + i.wrapping_mul(7919) % 9000)
        .map(|s| format!("{}:{:02}:{:02}", s / 3600, s / 60 % 60, s % 60))
        .collect();
    let leidas = Cell::new(0);

    // region: cadena
    let primeros: Vec<u32> = lineas
        .iter()
        .inspect(|_| leidas.set(leidas.get() + 1))
        .filter_map(|t| segundos(t))
        .filter(|&s| s < 3 * 3600)
        .take(3)
        .collect();
    // endregion
    println!("{primeros:?}, con {} líneas leídas", leidas.replace(0));

    // region: vectores
    let todas: Vec<u32> = lineas
        .iter()
        .inspect(|_| leidas.set(leidas.get() + 1))
        .filter_map(|t| segundos(t))
        .collect();
    let bajan: Vec<u32> = todas.into_iter().filter(|&s| s < 3 * 3600).collect();
    // endregion
    println!("{:?}, con {} líneas leídas", &bajan[..3], leidas.get());

    // region: recorrer
    let bien = ["2:45:10", "3:00:59", "4:12:00"];
    let mal = ["2:45:10", "abandona", "4:12:00"];
    let todas = |v: [&str; 3]| v.into_iter().map(segundos).collect::<Option<Vec<_>>>();
    println!("{:?}\n{:?}", todas(bien), todas(mal));
    // endregion
}
