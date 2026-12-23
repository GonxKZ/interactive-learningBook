fn reparte(total: Ent, entre: Ent) -> Texto {
    si entre != 0 y total / entre > 10 {
        devuelve "tocan a muchos";
    }
    devuelve "tocan a pocos o no hay nadie";
}

fn principal() {
    escribe(reparte(100, 5));
    escribe(reparte(100, 0));
}
