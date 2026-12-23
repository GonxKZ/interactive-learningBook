#include <cstdio>

// region: clases
struct Nodo {
    int linea = 1;
    virtual double valor() const { return 0; }
};

struct Numero : Nodo {
    double n = 2;
    double valor() const { return n; }
};
// endregion

// region: calcular
double calcular(const Nodo& nodo) {
    return nodo.valor();
}

int main() {
    Numero dos;
    std::printf("%g y %g\n", dos.valor(), calcular(dos));
}
// endregion
