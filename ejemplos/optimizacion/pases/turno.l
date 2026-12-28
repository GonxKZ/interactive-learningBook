fn turno(n: Ent) -> Ent {
    var jugadas = 0;
    var blancas = cierto;
    para i en 0..n {
        jugadas = jugadas + 2;
        blancas = no blancas;
    }
    devuelve jugadas;
}
