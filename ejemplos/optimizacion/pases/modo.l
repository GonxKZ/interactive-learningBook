fn modo(n: Ent) -> Ent {
    var paso = 1;
    var suma = 0;
    para i en 0..n {
        si paso > 1 {
            paso = 3;
        }
        suma = suma + paso;
    }
    devuelve suma;
}
