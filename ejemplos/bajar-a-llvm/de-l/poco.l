fn poco(n: Ent) -> Ent {
    si n < 0 o n > 1000 {
        devuelve 0;
    }
    devuelve n * n;
}

fn principal() {
    escribe(texto(poco(12)));
}
