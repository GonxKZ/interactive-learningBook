struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Numero : Nodo {
    double n;
    explicit Numero(double n) : n(n) {}
    double valor() const override { return n; }
};

[[gnu::noinline]] double uno_mas(const Nodo& nodo) { return nodo.valor() + 1; }

int main(int cuantos, char**) { return static_cast<int>(uno_mas(Numero(cuantos))); }
