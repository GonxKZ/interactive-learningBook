fn triple(n: Ent) -> Ent {
    var s = 0;
    var doble = 0;
    var cuadrado = 0;
    var resto = 0;
    para i en 0..n {
        doble = i + i;
        cuadrado = i * i;
        resto = i % 7;
        s = s + doble + cuadrado + resto;
    }
    devuelve s;
}
