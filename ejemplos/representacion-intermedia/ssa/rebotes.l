fn rebotes(n: Ent) -> Ent {
    var v = 0;
    para i en 0..n {
        si i % 2 == 0 {
            v = v + 1;
        } sino {
            v = v + 2;
        }
    }
    devuelve v;
}
