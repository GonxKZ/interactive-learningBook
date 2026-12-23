fn suma_cuadrados(hasta: Ent) -> Ent {
    var s = 0;
    para i en 1..hasta {
        s = s + i * i;
    }
    devuelve s;
}
