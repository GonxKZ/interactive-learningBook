fn contador() -> fn() -> Ent {
    var n = 0;
    devuelve fn() -> Ent {
        n = n + 1;
        devuelve n;
    };
}

fn principal() {
    sea a = contador();
    sea b = contador();
    a();
    a();
    sea ra = a();
    sea rb = b();
    escribe("a: " ++ texto(ra) ++ ", b: " ++ texto(rb));
}
