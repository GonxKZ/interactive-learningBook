#include <cstdio>
#include <typeinfo>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

// region: clases
struct Numero : Nodo {
    double valor() const override { return 1; }
};

struct Celda : Nodo, Observador {
    double guardado = 2;
    double valor() const override { return guardado; }
    void avisar() override { std::puts("la celda ya no está al día"); }
};
// endregion

// region: avisar
void avisar_si_quiere(Nodo& nodo) {
    if (auto* observador = dynamic_cast<Observador*>(&nodo)) observador->avisar();
    else std::puts("este nodo no escucha");
}
// endregion

int main() {
    // region: usar
    Celda celda;
    Numero uno;
    avisar_si_quiere(celda);
    avisar_si_quiere(uno);

    Nodo& nodo = uno;
    try {
        dynamic_cast<Celda&>(nodo).guardado = 3;
    } catch (const std::bad_cast& error) {
        std::printf("por referencia, %s\n", error.what());
    }

    const Observador* observador = &celda;
    std::printf("¿empieza en el mismo sitio? %s\n", dynamic_cast<const void*>(observador) == &celda ? "sí" : "no");
    // endregion
}
