// Un `Vec` de cada tipo. Lee un caso y escribe su memoria.
use std::io::Read;
use std::mem::size_of;
use std::num::NonZeroU32;

unsafe extern "C" {
    fn malloc_usable_size(sitio: *const u8) -> usize;
}

fn pedido(sitio: *const u8, cuantos: usize) -> usize {
    if cuantos == 0 { 0 } else { unsafe { malloc_usable_size(sitio) + 8 } }
}

fn octetos(sitio: *const u8, cuantos: usize) -> String {
    let leer = |i| unsafe { sitio.add(i).read_volatile() };
    (0..cuantos).map(|i| format!("{:02x}", leer(i))).collect::<Vec<_>>().join(" ")
}

fn iguales<T: PartialEq>(lista: &[T]) -> String {
    lista.windows(2).map(|par| if par[0] == par[1] { '1' } else { '0' }).collect()
}

fn valores<T: PartialEq>(numeros: &[Option<i64>], crear: impl Fn(Option<i64>) -> T) {
    let mut lista: Vec<T> = Vec::with_capacity(numeros.len());
    for numero in numeros {
        lista.push(crear(*numero));
    }
    let inicio = lista.as_ptr() as *const u8;
    println!("pedidos {}", pedido(inicio, lista.len()));
    for i in 0..lista.len() {
        println!("{i} {}", octetos(unsafe { inicio.add(i * size_of::<T>()) }, size_of::<T>()));
    }
    println!("iguales {}", iguales(&lista));
}

fn referencias<'a, T: PartialEq>(
    numeros: &[Option<i64>],
    orden: &[usize],
    ajenos: &'a mut Vec<u8>,
    crear: impl Fn(Option<&'a u8>) -> T,
) {
    let cuantos = numeros.iter().flatten().count();
    let mut lista: Vec<T> = Vec::with_capacity(numeros.len());
    *ajenos = Vec::with_capacity(cuantos);
    for puesto in orden {
        if let Some(numero) = numeros[*puesto] {
            ajenos.push(numero as u8);
        }
    }
    let ajenos: &'a [u8] = ajenos;
    let puesto_de = |i: usize| orden.iter().filter(|p| numeros[**p].is_some()).position(|p| *p == i);
    for i in 0..numeros.len() {
        lista.push(crear(puesto_de(i).map(|cual| &ajenos[cual])));
    }
    let inicio = lista.as_ptr() as *const u8;
    println!("pedidos {}", pedido(inicio, lista.len()) + pedido(ajenos.as_ptr(), cuantos));
    for i in 0..lista.len() {
        match puesto_de(i) {
            Some(cual) => {
                let dato = &ajenos[cual] as *const u8;
                println!("{i} suelto+{} {}", dato as usize - inicio as usize, octetos(dato, 1));
            }
            None => println!("{i} {}", octetos(unsafe { inicio.add(i * size_of::<T>()) }, size_of::<T>())),
        }
    }
    println!("iguales {}", iguales(&lista));
}

fn main() {
    // Todo lo que se pide antes de la lista se queda sin soltar: así no deja huecos en el montón.
    let mut texto = String::with_capacity(1 << 17);
    std::io::stdin().read_to_string(&mut texto).unwrap();
    let mut partes = texto.split_ascii_whitespace();
    let cual = partes.next().unwrap();
    let n: usize = partes.next().unwrap().parse().unwrap();
    let mut orden: Vec<usize> = Vec::with_capacity(n);
    orden.extend(partes.by_ref().take(n).map(|parte| parte.parse::<usize>().unwrap()));
    let mut numeros: Vec<Option<i64>> = Vec::with_capacity(n);
    numeros.extend(partes.map(|parte| parte.parse().ok()));
    let mut ajenos: Vec<u8> = Vec::new();
    println!("tipo {cual}");
    // Lo que se ha soltado al arrancar deja huecos pequeños: se tapan, para que la lista y sus bytes salgan
    // seguidos.
    for bytes in (24..1040).step_by(16) {
        for _ in 0..64 {
            std::mem::forget(std::hint::black_box(Vec::<u8>::with_capacity(bytes)));
        }
    }
    let _: Option<NonZeroU32> = None;
    match cual {
        // CASOS
        _ => panic!("No existe el tipo {cual}"),
    }
}
