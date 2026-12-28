fn alterna(n: Ent) -> Ent {
    var sube = 0;
    var baja = 0;
    para i en 0..n {
        si i % 2 == 0 {
            sube = i;
        } sino {
            baja = sube - i;
        }
    }
    devuelve baja;
}
