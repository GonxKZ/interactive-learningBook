fn area(n: Ent, k: Ent) -> Ent {
    var t = n * k;
    para i en 0..k {
        si i > 2 {
            t = t + n * k;
        }
    }
    devuelve t;
}
