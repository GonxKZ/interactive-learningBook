struct Dice(usize);

impl Iterator for Dice {
    type Item = u8;
    fn next(&mut self) -> Option<u8> {
        self.0 = self.0.checked_sub(1)?;
        Some(7)
    }
}
impl ExactSizeIterator for Dice {
    fn len(&self) -> usize {
        self.0 * 100
    }
}

/// Reúne lo que da el iterador, sin comprobar el sitio cada vez.
fn reune(de: impl ExactSizeIterator<Item = u8>) -> Vec<u8> {
    let cuantos = de.len();
    let mut todos = Vec::with_capacity(cuantos);
    let p: *mut u8 = todos.as_mut_ptr();
    for (i, uno) in de.enumerate() {
        unsafe { p.add(i).write(uno) };
    }
    unsafe { todos.set_len(cuantos) };
    todos
}

fn main() {
    println!("{:?}", &reune(Dice(3))[..6]);
}
