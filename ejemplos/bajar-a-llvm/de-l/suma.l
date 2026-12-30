fn cuadrado(n: Ent) -> Ent {
    devuelve n * n;
}

fn cuadrados(n: Ent) -> Ent {
    var suma = 0;
    para i en 0..n {
        suma = suma + i * i;
    }
    devuelve suma;
}

fn principal() {
    escribe(texto(cuadrado(12)));
    escribe(texto(cuadrados(1000)));
}
