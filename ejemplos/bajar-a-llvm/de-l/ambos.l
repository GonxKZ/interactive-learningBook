fn dentro(n: Ent, tope: Ent) -> Bool {
    devuelve 0 <= n y n < tope;
}

fn principal() {
    si dentro(3, 8) {
        escribe("dentro");
    }
}
