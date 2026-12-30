use std::pin::{Pin, pin};

async fn espera() -> [u8; 100] {
    [7; 100]
}

fn donde<T>(clavado: &Pin<Box<T>>) -> usize {
    (&raw const **clavado).addr()
}

fn main() {
    let uno = Box::pin(espera());
    let antes = donde(&uno);
    let lista = vec![uno];
    println!("la caja se ha movido, ¿y el futuro? {}", donde(&lista[0]) != antes);

    let en_la_pila = pin!(espera());
    println!("un Pin mide {} bytes", size_of_val(&en_la_pila));

    let mut texto = String::from("ola");
    let mut clavado = Pin::new(&mut texto);
    clavado.insert(0, 'h');
    let sacado = std::mem::take(&mut *clavado);
    println!("{sacado:?} se ha sacado de su Pin, y queda {texto:?}");
}
