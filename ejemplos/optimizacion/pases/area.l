fn area(n: Ent, lado: Ent) -> Ent {
    var total = 0;
    para i en 0..n {
        total = total + lado * lado;
    }
    devuelve total;
}
