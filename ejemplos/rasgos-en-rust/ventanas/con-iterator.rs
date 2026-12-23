struct Parejas {
    notas: Vec<i32>,
    donde: usize,
}

impl Iterator for Parejas {
    type Item = &mut [i32];

    fn next(&mut self) -> Option<&mut [i32]> {
        let trozo = self.notas.get_mut(self.donde..self.donde + 2)?;
        self.donde += 1;
        Some(trozo)
    }
}

fn main() {}
