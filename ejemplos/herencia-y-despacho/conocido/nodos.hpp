struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Abierta : Nodo {
    double n = 2;
    double valor() const override;
};

struct Cerrada final : Nodo {
    double n = 2;
    double valor() const override;
};
