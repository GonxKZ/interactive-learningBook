use std::rc::Rc;

fn main() {
    let mut a = Rc::new(vec![1, 2, 3]);
    let donde = Rc::as_ptr(&a);
    Rc::make_mut(&mut a).push(4);
    println!("la usa uno: {a:?}, y sigue en el mismo sitio: {}", Rc::as_ptr(&a) == donde);

    let b = Rc::clone(&a);
    println!("la usan dos, y es la misma: {}", Rc::ptr_eq(&a, &b));
    Rc::make_mut(&mut a).push(5);
    println!("al escribir se separan: {a:?} y {b:?}");
}
