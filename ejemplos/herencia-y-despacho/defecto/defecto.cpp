#include <cstdio>

// region: clases
struct Nodo {
    virtual void escribir(int decimales = 1) const {
        std::printf("Nodo con %d\n", decimales);
    }
    virtual ~Nodo() = default;
};

struct Numero : Nodo {
    void escribir(int decimales = 3) const override {
        std::printf("Numero con %d\n", decimales);
    }
};
// endregion

int main() {
    // region: usar
    Numero dos;
    const Nodo& nodo = dos;
    dos.escribir();
    nodo.escribir();
    // endregion
}
