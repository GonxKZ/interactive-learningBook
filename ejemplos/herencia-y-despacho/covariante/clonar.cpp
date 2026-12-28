#include <cstdio>

// region: clases
struct Nodo {
    virtual Nodo* clonar() const = 0;
    virtual ~Nodo() = default;
};

struct Numero : Nodo {
    double n = 2;
    Numero* clonar() const override { return new Numero(*this); }
};
// endregion

int main() {
    // region: usar
    Numero dos;
    Numero* otro = dos.clonar();
    otro->n = 7;

    const Nodo& nodo = dos;
    Nodo* tercero = nodo.clonar();
    // endregion
    std::printf("%g y %g\n", dos.n, otro->n);
    delete otro;
    delete tercero;
}
