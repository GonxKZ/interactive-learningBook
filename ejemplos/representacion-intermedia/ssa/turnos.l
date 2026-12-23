fn turnos(n: Ent) -> Ent {
    var a = 1;
    var b = 2;
    para i en 0..n {
        sea t = a;
        a = b;
        b = t;
    }
    devuelve a;
}
