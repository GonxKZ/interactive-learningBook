fn golpes(n: Ent, fuerza: Ent) -> Ent {
    sea nivel = 1;
    var extra = 0;
    si nivel > 5 {
        extra = 10;
    }
    var total = 0;
    para i en 0..n {
        sea mitad = fuerza / 2;
        sea critico = i % 10 == 0;
        total = total + mitad * mitad + fuerza / 2 + extra;
    }
    devuelve total;
}
