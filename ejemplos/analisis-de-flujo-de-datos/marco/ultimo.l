fn ultimo(n: Ent) -> Ent {
    var s = 0;
    var antes = 0;
    var penultimo = 0;
    para i en 0..n {
        penultimo = antes;
        antes = i;
        s = s + i;
    }
    devuelve s;
}
