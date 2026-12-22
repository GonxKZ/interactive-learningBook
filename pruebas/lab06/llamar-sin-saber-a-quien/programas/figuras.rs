// La lista de figuras en Rust. `medir.ts` sustituye las marcas de cada variante y la compila:
//   @OPERACIONES  las firmas del rasgo · @NOMBRADO  si hay un segundo rasgo · @GENERICO  una lista por tipo
// Lee las figuras y unas preguntas («bloque desplazamiento bytes») y contesta con lo que hay en la memoria.
#![allow(dead_code, unused)]
use std::collections::BTreeMap;
use std::io::Read;

trait Forma { /*@FIRMAS*/ }
trait Nombrado { fn codigo(&self) -> u64; }
struct Circulo { /*@ID*/ r: f64 }
struct Rectangulo { /*@ID*/ ancho: f64, alto: f64 }
struct Triangulo { /*@ID*/ base: f64, altura: f64 }
/*@IMPLEMENTACIONES*/

/*@BUCLES*/

fn palabras(x: &dyn Forma) -> [usize; 2] { unsafe { std::mem::transmute(x) } }
fn palabras_de_nombrado(x: &dyn Nombrado) -> [usize; 2] { unsafe { std::mem::transmute(x) } }

fn main() {
    let mut texto = String::with_capacity(1 << 16);
    std::io::stdin().read_to_string(&mut texto).unwrap();
    let mut datos = texto.split_ascii_whitespace();
    let n: usize = datos.next().unwrap().parse().unwrap();
    let mut figuras: Vec<(usize, f64, f64)> = Vec::with_capacity(32);
    for _ in 0..n {
        let mut otro = || datos.next().unwrap().parse::<f64>().unwrap();
        figuras.push((otro() as usize, otro(), otro()));
    }
    let mut sitios: Vec<(String, usize)> = Vec::with_capacity(80);
    let mut nombres: Vec<String> = (0..n).map(|i| format!("objeto-{}", i + 1)).collect();
    // Los trozos que se han soltado por el camino se vuelven a pedir, para que lo que sigue sea nuevo.
    let [mut nombre_circulo, mut nombre_rectangulo, mut nombre_triangulo] = ["circulo", "rectangulo", "triangulo"].map(|t| format!("lista-{t}"));
    let gastar: Vec<Vec<u8>> = (0..64).flat_map(|_| (24..=600).step_by(16).map(Vec::with_capacity)).collect();
    /*@LISTAS*/
    /*@FUNCIONES*/
    for (nombre, direccion) in &sitios { println!("{nombre} {direccion}"); }
    println!("-");
    let sitios: BTreeMap<String, usize> = sitios.into_iter().collect();
    while let (Some(bloque), Some(donde), Some(bytes)) = (datos.next(), datos.next(), datos.next()) {
        let direccion = (sitios.get(bloque).copied().unwrap_or(0) as isize + donde.parse::<isize>().unwrap()) as *const u8;
        let mut valor = [0u8; 8];
        if sitios.contains_key(bloque) { for i in 0..bytes.parse::<usize>().unwrap() { valor[i] = unsafe { *direccion.add(i) }; } }
        println!("{}", u64::from_le_bytes(valor));
    }
}
