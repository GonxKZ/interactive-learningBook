// region: clases
struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

struct Celda : Nodo, Observador {
    double guardado = 2;
    bool al_dia = true;
    double valor() const override;
    void avisar() override;
};
// endregion

// region: avisar
void repintar(const Celda& celda);

void Celda::avisar() {
    if (!al_dia) return;
    al_dia = false;
    repintar(*this);
}
// endregion
