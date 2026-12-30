fn junta(a: Ent, b: Ent) -> Ent {
    devuelve a + b;
}

fn principal() {
    escribe(texto(junta(9223372036854775807, 1)));
}
