#include <cstdio>

// region: clases
struct Nodo {
    Nodo() {
        std::printf("al construir el Nodo:   ");
        presentar();
    }
    virtual void presentar() const { std::puts("soy un Nodo"); }
    virtual ~Nodo() {
        std::printf("al destruir el Nodo:    ");
        presentar();
    }
};

struct Numero : Nodo {
    Numero() {
        std::printf("al construir el Numero: ");
        presentar();
    }
    void presentar() const override { std::puts("soy un Numero"); }
};
// endregion

int main() {
    // region: usar
    Numero dos;
    const Nodo& nodo = dos;
    std::printf("ya hecho:               ");
    nodo.presentar();
    // endregion
}
