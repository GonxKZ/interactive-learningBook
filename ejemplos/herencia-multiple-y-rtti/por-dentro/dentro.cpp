#include <cstddef>
#include <cstdio>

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

std::ptrdiff_t lejos(const void* de, const void* a) {
    return static_cast<const char*>(a) - static_cast<const char*>(de);
}

int main() {
    // region: mirar
    Celda celda;
    Nodo* nodo = &celda;
    Observador* observador = &celda;
    std::printf("Celda mide %zu\n", sizeof(Celda));
    std::printf("Nodo en el %td, Observador en el %td\n", lejos(&celda, nodo), lejos(&celda, observador));
    std::printf("guardado en el %td, al_dia en el %td\n", lejos(&celda, &celda.guardado), lejos(&celda, &celda.al_dia));

    Celda* vuelta = static_cast<Celda*>(observador);
    std::printf("de vuelta, en el %td\n", lejos(&celda, vuelta));
    // endregion
}
