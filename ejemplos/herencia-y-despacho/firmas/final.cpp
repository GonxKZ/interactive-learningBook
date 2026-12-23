// region: final
struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Numero : Nodo {
    double n = 2;
    double valor() const final { return n; }
};

struct Porcentaje : Numero {
    double valor() const override { return n / 100; }
};
// endregion

struct Cerrada final : Numero {};
struct Otra : Cerrada {};

int main() {}
