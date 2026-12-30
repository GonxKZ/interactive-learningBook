struct Agenda {
    nombres: Vec<String>,
}

impl Agenda {
    fn primero(&self, si_no_hay: &str) -> &str {
        println!("si no hay: {si_no_hay}");
        &self.nombres[0]
    }
}

fn recortar(texto: &str) -> &str {
    texto.trim()
}

fn unir(a: &str, b: &str) -> String {
    format!("{a} {b}")
}

fn elegir<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.is_empty() { b } else { a }
}

fn version() -> &'static str {
    "1.0"
}

fn main() {
    let _: for<'a> fn(&'a str) -> &'a str = recortar;
    let _: for<'a, 'b> fn(&'a str, &'b str) -> String = unir;
    let _: for<'a, 'b> fn(&'a Agenda, &'b str) -> &'a str = Agenda::primero;

    let agenda = Agenda { nombres: vec![String::from("Ada")] };
    let nombre = agenda.primero("nadie");
    println!("{}, {}", unir(recortar(" hola "), nombre), elegir("", version()));
}
