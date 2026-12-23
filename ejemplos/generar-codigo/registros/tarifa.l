fn tarifa(n: Ent, fijo: Ent) -> Ent {
    si n < 10 {
        sea a = n + 1;
        sea b = n + 2;
        sea c = n + 3;
        devuelve a * b * c * n;
    }
    devuelve fijo;
}
