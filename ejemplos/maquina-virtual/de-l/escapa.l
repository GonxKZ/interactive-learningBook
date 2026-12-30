fn busca(limite: Ent) -> fn() -> Ent {
    para i en 0..limite {
        si i * i > 50 {
            devuelve fn() -> Ent { devuelve i; };
        }
    }
    devuelve fn() -> Ent { devuelve 0; };
}

fn principal() {
    sea primero = busca(100);
    escribe(texto(primero()));
}
