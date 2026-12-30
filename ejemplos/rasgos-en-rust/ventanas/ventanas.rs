trait Prestador {
    type Trozo<'a>
    where
        Self: 'a;

    fn siguiente<'a>(&'a mut self) -> Option<Self::Trozo<'a>>;
}

struct Parejas {
    notas: Vec<i32>,
    donde: usize,
}

impl Prestador for Parejas {
    type Trozo<'a> = &'a mut [i32];

    fn siguiente<'a>(&'a mut self) -> Option<&'a mut [i32]> {
        let trozo = self.notas.get_mut(self.donde..self.donde + 2)?;
        self.donde += 1;
        Some(trozo)
    }
}

fn main() {
    let mut parejas = Parejas { notas: vec![1, 2, 3, 4], donde: 0 };
    while let Some(trozo) = parejas.siguiente() {
        trozo[1] += trozo[0];
    }
    println!("{:?}", parejas.notas);
}
