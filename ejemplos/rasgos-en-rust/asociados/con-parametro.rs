trait Sacar<T> {
    fn sacar(&self) -> T;
}

struct Nota(u32);

impl Sacar<u32> for Nota {
    fn sacar(&self) -> u32 {
        self.0
    }
}

impl Sacar<String> for Nota {
    fn sacar(&self) -> String {
        format!("un {}", self.0)
    }
}

fn main() {
    let texto: String = Nota(7).sacar();
    println!("{texto}");
    let que = Nota(7).sacar();
}
