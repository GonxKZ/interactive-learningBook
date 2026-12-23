#include <cstdio>

// region: clases
struct Nodo {
    virtual double valor() const { return 0; }
    virtual ~Nodo() = default;
};

struct Numero : Nodo {
    double n = 2;
    double valor() override { return n; }
};
// endregion

double calcular(const Nodo& nodo) { return nodo.valor(); }

int main() {
    Numero dos;
    std::printf("%g\n", calcular(dos));
}
