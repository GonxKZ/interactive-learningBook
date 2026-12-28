fn anidados(n: Ent) -> Ent {
    var a = 4;
    var b = 2;
    si a > b {
        si n > 0 {
            b = a - 2;
        } sino {
            a = b * 2;
        }
    } sino {
        b = n;
    }
    devuelve a * b;
}
