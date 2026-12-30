fn uno() -> Ent { escribe("uno"); devuelve 1; }
fn dos() -> Ent { escribe("dos"); devuelve 2; }
fn tres() -> Ent { escribe("tres"); devuelve 3; }

fn principal() {
    escribe(texto(uno() + dos() * tres()));
}
