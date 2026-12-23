struct Mirando<'a>(&'a Vec<i32>);

impl Drop for Mirando<'_> {
    fn drop(&mut self) {
        println!("había {}", self.0.len());
    }
}

fn main() {
    let mut notas = vec![7, 8, 9];
    let vista = Mirando(&notas);
    println!("miro {}", vista.0[0]);
    notas.push(10);
}
