fn main() {
    let lista;
    let texto = String::from("hola");
    lista = vec![&texto];
    println!("{}", lista.len());
}
