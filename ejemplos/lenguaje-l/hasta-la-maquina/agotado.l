fn principal() {
    var s = 0;
    para i en 0..1000 {
        para j en 0..999 {
            s = s + 1;
        }
    }
    escribe(texto(s));
}
