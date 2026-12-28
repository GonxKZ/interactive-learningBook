struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};
struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};
struct Celda : Nodo, Observador {
    double valor() const override;
    void avisar() override;
};

// region: convertir
Observador* por_puntero(Celda* celda) { return celda; }
Observador& por_referencia(Celda& celda) { return celda; }
// endregion
