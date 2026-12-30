struct Punto {
    int x, y;
    int suma() const;
    int suma_explicita(this const Punto &yo);
    int suma_por_valor(this Punto yo);
};

int Punto::suma() const { return x + y; }
int Punto::suma_explicita(this const Punto &yo) { return yo.x + yo.y; }
int Punto::suma_por_valor(this Punto yo) { return yo.x + yo.y; }
