fn camino(n: Ent) -> Ent {
    var doble = n * 2;
    var r = 0;
    si n > 10 { r = 1; }
    si n < 5 {
        si r == 1 { r = doble; }
    }
    devuelve r;
}
