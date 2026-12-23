use std::cell::RefCell;

fn main() {
    let cola = RefCell::new(Vec::<u32>::new());
    let cuantos = cola.borrow().len();
    match cuantos {
        0 => cola.borrow_mut().push(1),
        _ => println!("ya había algo"),
    }
    println!("{:?}", cola.borrow());
}
