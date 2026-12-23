mod contar;
use contar::mide;

fn segundos(texto: &str) -> Option<u32> {
    let (h, resto) = texto.split_once(':')?;
    let (m, s) = resto.split_once(':')?;
    let n = |x: &str| x.parse::<u32>().ok();
    Some(n(h)? * 3600 + n(m)? * 60 + n(s)?)
}

fn main() {
    // region: opcion
    let marca = segundos("3:52:10");
    let por_km = marca.map(|s| f64::from(s) / 42.195);
    println!("{por_km:.1?} y {:?}", segundos("abandona").map(|s| s / 42));
    // endregion

    // region: vector
    let marcas: Vec<u32> = (0..1000).map(|i| 9000 + i * 7).collect();
    let donde = marcas.as_ptr() as usize;
    let (peticiones, ritmos) = mide(|| {
        marcas.into_iter().map(|s| s as f32 / 42.195).collect::<Vec<f32>>()
    });
    // endregion
    println!("de Vec<u32> a Vec<f32>: {peticiones} peticiones");
    println!("en el mismo sitio: {}", ritmos.as_ptr() as usize == donde);
    let (peticiones, _) = mide(|| {
        ritmos.into_iter().map(f64::from).collect::<Vec<f64>>()
    });
    println!("de Vec<f32> a Vec<f64>: {peticiones} peticiones");

    // region: ley
    let suma = |x: f32| x + 0.5;
    let doble = |x: f32| x * 2.0;
    let una: Vec<f32> = (0..1000).map(|i| i as f32).collect();
    let otra = una.clone();
    let (a, dos_veces) = mide(|| {
        let medio: Vec<f32> = una.iter().map(|&x| suma(x)).collect();
        medio.iter().map(|&x| doble(x)).collect::<Vec<f32>>()
    });
    let (b, juntas) = mide(|| {
        otra.iter().map(|&x| doble(suma(x))).collect::<Vec<f32>>()
    });
    // endregion
    println!("dos map: {a} peticiones, uno: {b}, iguales: {}", dos_veces == juntas);
}
