use std::rc::Rc;

fn main() {
    let mut notas = Rc::new(vec![7, 8]);
    Rc::make_mut(&mut notas).push(9);
    let otra = Rc::clone(&notas);
    println!("{:?}", Rc::get_mut(&mut notas));
    Rc::make_mut(&mut notas).push(10);
    println!("{notas:?} {otra:?}");
}
