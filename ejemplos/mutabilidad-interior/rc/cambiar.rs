use std::rc::Rc;

fn main() {
    let notas = Rc::new(vec![7, 8]);
    let otra = Rc::clone(&notas);
    notas.push(9);
    println!("{otra:?}");
}
