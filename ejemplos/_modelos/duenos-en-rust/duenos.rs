struct Punto {
    x: i32,
    y: i32,
}

fn largo(texto: &str) -> usize {
    texto.len()
}

fn gastar(nombres: Vec<String>) -> usize {
    nombres.len()
}

fn main() {
    let saludo = String::from("hola");
    let otro = saludo; // saludo se queda sin nada: ahora manda otro
    let letras = largo(&otro);
    let punto = Box::new(Punto { x: 3, y: letras as i32 });
    let mut nombres = vec![otro, String::from("ana")];
    nombres.push(String::from("luz"));
    let quizas: Option<i32> = Some(punto.x);
    let suma = quizas.unwrap_or(0) + punto.y;
    let cuantos = gastar(nombres);
    println!("{suma} {cuantos}");
}
