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
    escribe("a: " ++ texto(a()) ++ ", b: " ++ texto(b()));
}
