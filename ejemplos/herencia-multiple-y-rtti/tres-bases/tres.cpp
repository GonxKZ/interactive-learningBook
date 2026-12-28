// region: clases
struct Nodo {
    virtual double valor() const = 0;
    int linea = 0;
};

struct Observador {
    virtual void avisar() = 0;
};

struct Dibujable {
    virtual void dibujar() const = 0;
    virtual void borrar() const = 0;
    int x = 0, y = 0;
};

struct Celda : Nodo, Observador, Dibujable {
    double guardado = 2;
    void dibujar() const override {}
    void borrar() const override {}
    double valor() const override { return guardado; }
    void avisar() override {}
};
// endregion

Celda celda;
