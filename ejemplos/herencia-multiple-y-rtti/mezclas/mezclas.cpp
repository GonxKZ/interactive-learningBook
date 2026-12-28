#include <cstdio>
#include <vector>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

// region: mezcla
template <class Propia>
struct Contada {
    static inline int vivas = 0;
    Contada() { ++vivas; }
    Contada(const Contada&) { ++vivas; }
    ~Contada() { --vivas; }
};

struct Celda : Nodo, Contada<Celda> {
    double guardado = 2;
    double valor() const override { return guardado; }
};

struct Numero : Nodo, Contada<Numero> {
    double n = 1;
    double valor() const override { return n; }
};
// endregion

struct Suelta : Nodo {
    double guardado = 2;
    double valor() const override { return guardado; }
};

int main() {
    // region: usar
    std::vector<Celda> celdas(3);
    Numero uno;
    celdas.pop_back();
    std::printf("%d celdas y %d número\n", Celda::vivas, Numero::vivas);
    std::printf("Celda mide %zu, y sin la mezcla, %zu\n", sizeof(Celda), sizeof(Suelta));
    // endregion
}
