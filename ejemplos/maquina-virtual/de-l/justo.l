fn principal() {
    var suma = 0;
    para i en 0..1000 {
        para j en 0..998 {
            suma = suma + 1;
        }
    }
    escribe(texto(suma));
}
