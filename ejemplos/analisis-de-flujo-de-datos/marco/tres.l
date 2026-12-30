fn tres(socio: Bool) -> Ent {
    var x = 1;
    var y = 2;
    si socio {
        x = 2;
        y = 1;
    }
    devuelve x + y;
}
