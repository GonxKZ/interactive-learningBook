fn principal() {
    var n = 0;
    sea suma = fn() { n = n + 1; };
    suma();
    suma();
    escribe(texto(n));
}
