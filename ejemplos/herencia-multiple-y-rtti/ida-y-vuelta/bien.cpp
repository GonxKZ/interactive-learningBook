#include <cstdio>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

// region: biblioteca
// Una biblioteca de C guarda una función y un dato, y los usa más tarde.
using Funcion = void (*)(void* dato);
struct Encargo {
    Funcion funcion;
    void* dato;
};
// endregion

// region: celda
struct Celda : Nodo, Observador {
    double guardado = 2;
    bool al_dia = true;
    double valor() const override { return guardado; }
    void avisar() override { al_dia = false; }
};

void al_cambiar(void* dato) { static_cast<Observador*>(dato)->avisar(); }

int main() {
    Celda celda;
    Encargo encargo{al_cambiar, static_cast<Observador*>(&celda)};
    encargo.funcion(encargo.dato);
    std::printf("¿al día? %s\n", celda.al_dia ? "sí" : "no");
}
// endregion
