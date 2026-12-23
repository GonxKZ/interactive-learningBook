// region: fichas
struct Punto {
    double x, y;
};

struct Nodo {
    virtual double valor() const { return 0; }
    virtual ~Nodo() = default;
};

struct Numero : Nodo {
    double valor() const override { return 1; }
};
// endregion

Punto punto;
Numero numero;
