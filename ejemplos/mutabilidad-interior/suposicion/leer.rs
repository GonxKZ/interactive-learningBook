use std::cell::Cell;

#[unsafe(no_mangle)]
pub fn normal(n: &i32, avisar: fn()) -> bool {
    let antes = *n;
    avisar();
    antes == *n
}

#[unsafe(no_mangle)]
pub fn con_celda(n: &Cell<i32>, avisar: fn()) -> bool {
    let antes = n.get();
    avisar();
    antes == n.get()
}
