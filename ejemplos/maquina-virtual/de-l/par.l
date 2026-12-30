estructura Par { suma: fn(), mira: fn() -> Ent }

fn contador() -> Par {
    var n = 0;
    devuelve Par {
        suma: fn() { n = n + 1; },
        mira: fn() -> Ent { devuelve n; },
    };
}

fn principal() {
    sea c = contador();
    c.suma();
    escribe(texto(c.mira()));
}
