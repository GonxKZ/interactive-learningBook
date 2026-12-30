fn precio(n: Ent, socio: Bool) -> Ent {
    var margen = 5;
    var descuento = 0;
    si socio {
        descuento = 20;
    }
    devuelve n + margen - descuento;
}
