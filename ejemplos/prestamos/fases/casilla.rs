fn main() {
    let mut textos = vec![String::from("hola")];
    textos[0].push_str({
        textos.push(String::from("otro"));
        ", mundo"
    });
}
