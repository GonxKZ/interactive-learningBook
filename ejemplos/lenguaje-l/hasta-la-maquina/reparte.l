fn reparte(n: Ent) -> Ent {
    var total = 0;
    var resto = 0;
    var tercio = 0;
    para i en 0..n {
        resto = i % 3;
        tercio = i / 3;
        si resto == 0 {
            total = total + tercio;
        }
    }
    devuelve total;
}

fn principal() {
    escribe(texto(reparte(10)));
}
