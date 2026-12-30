fn principal() {
    var linea = "ja";
    para i en 0..40 {
        linea = linea ++ linea;
        escribe("vuelta " ++ texto(i));
    }
}
