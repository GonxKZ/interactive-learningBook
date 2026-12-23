struct Numero;
struct Suma;
struct Menos;

// region: menos
struct Visitante {
    virtual ~Visitante() = default;
    virtual void visita(const Numero&) = 0;
    virtual void visita(const Suma&) = 0;
    virtual void visita(const Menos&) = 0;  // se acaba de añadir
};

struct Cuenta : Visitante {  // esta es de antes
    void visita(const Numero&) override { ++nodos; }
    void visita(const Suma&) override { ++nodos; }
    int nodos = 0;
};
Cuenta cuenta;
// endregion
