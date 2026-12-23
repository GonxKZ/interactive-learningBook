fn mayor(a: Ent, b: Ent) -> Ent {
    si a > b {
        devuelve a;
    }
    devuelve b;
}

fn principal() {
    escribe(texto(mayor(3, 8)));
}
