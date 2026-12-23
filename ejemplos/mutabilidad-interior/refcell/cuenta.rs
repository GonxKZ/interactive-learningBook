use std::cell::RefCell;

fn main() {
    let notas = RefCell::new(vec![7, 8]);

    let una = notas.borrow();
    let otra = notas.borrow();
    println!("leyendo {} y {}", una[0], otra[1]);
    println!("¿se puede escribir? {}", notas.try_borrow_mut().is_ok());

    drop(una);
    drop(otra);
    println!("¿y ahora? {}", notas.try_borrow_mut().is_ok());

    notas.borrow_mut().push(9);
    println!("{:?}", notas.borrow());
    println!("{} bytes frente a {}", size_of::<RefCell<u32>>(), size_of::<u32>());
}
