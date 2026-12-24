fn principal() {
    var ultimo = "";
    para i en 0..100 {
        sea saluda = fn() -> Texto { devuelve "hola, " ++ texto(i); };
        ultimo = saluda();
    }
    escribe(ultimo);
}
