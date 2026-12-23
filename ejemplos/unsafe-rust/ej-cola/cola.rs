use std::cell::UnsafeCell;

/// Una cola en la que se puede quitar sin pedirla con `&mut`.
struct Cola(UnsafeCell<Vec<String>>);

impl Cola {
    fn primera(&self) -> Option<&String> {
        unsafe { (*self.0.get()).first() }
    }

    fn quita(&self) -> Option<String> {
        unsafe { (*self.0.get()).pop() }
    }
}

fn main() {
    let cola = Cola(UnsafeCell::new(vec!["una frase que ocupa sitio en el montón".to_string()]));
    let primera = cola.primera().unwrap();
    cola.quita();
    println!("{primera}");
}
