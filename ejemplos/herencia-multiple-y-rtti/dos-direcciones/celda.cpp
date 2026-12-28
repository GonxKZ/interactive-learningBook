#include <cstdio>

// region: clases
struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

struct Celda : Nodo, Observador {
    double guardado = 2;
    bool al_dia = true;
    double valor() const override { return guardado; }
    void avisar() override { al_dia = false; }
};
// endregion

int main() {
    // region: comparar
    Celda celda;
    Observador* observador = &celda;
    std::printf("como punteros, %s\n", observador == &celda ? "iguales" : "distintos");

    const void* una = &celda;
    const void* otra = observador;
    std::printf("como direcciones, %s\n", una == otra ? "iguales" : "distintas");
    // endregion
}
