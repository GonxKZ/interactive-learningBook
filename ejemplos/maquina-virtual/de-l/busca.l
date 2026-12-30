fn primero(meta: Ent) -> Texto {
    para a en 2..meta {
        para b en a..meta {
            si a * b == meta {
                devuelve texto(a) ++ " por " ++ texto(b);
            }
        }
    }
    devuelve "es primo";
}

fn principal() {
    escribe(primero(91));
    escribe(primero(97));
}
