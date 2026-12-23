use std::marker::PhantomData;

struct Vista<'a, T> {
    inicio: *const T,
    cuantos: usize,
    _presta: PhantomData<&'a T>,
}

impl<'a, T> Vista<'a, T> {
    fn nueva(notas: &'a [T]) -> Vista<'a, T> {
        Vista { inicio: notas.as_ptr(), cuantos: notas.len(), _presta: PhantomData }
    }

    fn ultima(&self) -> Option<&'a T> {
        if self.cuantos == 0 {
            return None;
        }
        // SAFETY: `inicio` sale de un trozo de `cuantos` elementos que sigue prestado durante 'a.
        Some(unsafe { &*self.inicio.add(self.cuantos - 1) })
    }
}

fn main() {
    let notas = vec![7, 8, 9];
    let vista = Vista::nueva(&notas);
    println!("{:?}, {} bytes", vista.ultima(), size_of_val(&vista));
}
