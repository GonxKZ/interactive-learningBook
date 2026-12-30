fn firme(n: Ent) -> Ent {
    var paso = 1;
    var s = 0;
    para i en 0..n {
        s = s + paso;
        si s > 100 {
            paso = 1;
        }
    }
    devuelve s;
}
