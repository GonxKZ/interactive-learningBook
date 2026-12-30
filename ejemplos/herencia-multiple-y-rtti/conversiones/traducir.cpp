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

struct Hoja final : Nodo {
    double valor() const override;
};

// region: tres
Celda* hacia_abajo(Nodo* nodo) { return dynamic_cast<Celda*>(nodo); }
Observador* de_lado(Nodo* nodo) { return dynamic_cast<Observador*>(nodo); }
const void* al_principio(Observador* o) { return dynamic_cast<const void*>(o); }
Hoja* a_una_final(Nodo* nodo) { return dynamic_cast<Hoja*>(nodo); }
// endregion
