fn mil() -> Ent {
    var suma = 0;
    para i en 0..1000 {
        suma = suma + i * i;
    }
    devuelve suma;
}

fn principal() {
    escribe(texto(mil()));
}
