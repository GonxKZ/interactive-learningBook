fn cuadrado(n: Ent) -> Ent {
    devuelve n * n;
}

fn principal() {
    var suma = 0;
    para i en 1..11 {
        suma = suma + cuadrado(i);
    }
    escribe("suma de cuadrados: " ++ texto(suma));
    escribe("7 / -2 = " ++ texto(7 / -2) ++ ", 7 % -2 = " ++ texto(7 % -2));
    escribe("0.1 + 0.2 = " ++ texto(0.1 + 0.2));
    escribe("1.0 / 0.0 = " ++ texto(1.0 / 0.0));
}
