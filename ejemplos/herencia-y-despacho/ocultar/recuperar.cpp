#include <cstdio>

// region: clases
struct Nodo {
    void escribir(int veces) const {
        std::printf("Nodo, %d veces\n", veces);
    }
};

struct Numero : Nodo {
    using Nodo::escribir;
    void escribir(double escala) const {
        std::printf("Numero, a escala %g\n", escala);
    }
};
// endregion

int main() {
    // region: usar
    Numero dos;
    dos.escribir(3);
    // endregion
}
