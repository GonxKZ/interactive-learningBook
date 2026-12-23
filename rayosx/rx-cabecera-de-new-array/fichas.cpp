struct Ficha {
    int numero = 0;
    ~Ficha();
};

Ficha* pedir_tres() {
    return new Ficha[3];
}

void borrar(Ficha* fichas) {
    delete[] fichas;
}

struct Punto {
    int x, y;
};

Punto* pedir_puntos() {
    return new Punto[3];
}
