fn segundos(dias: Ent) -> Ent {
    devuelve dias * (24 * 60 * 60);
}

fn principal() {
    escribe(texto(segundos(365)));
}
