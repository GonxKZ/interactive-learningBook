struct Aristas {
    int a, b, c;     // lo que valen en el primer píxel
    int da, db, dc;  // lo que cambian al pasar al siguiente
};

int cubiertos(Aristas e) {
    int cuantos = 0;
    for (int i = 0; i < 256; ++i) {
        const int a = e.a + i * e.da;
        const int b = e.b + i * e.db;
        const int c = e.c + i * e.dc;
        cuantos += (a | b | c) >= 0;
    }
    return cuantos;
}
