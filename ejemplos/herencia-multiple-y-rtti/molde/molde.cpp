#include <cstdio>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

// region: celda
struct Celda : Nodo, Observador {
    double guardado = 2;
    bool al_dia = true;
    double valor() const override {
        std::puts("Celda::valor");
        return guardado;
    }
    void avisar() override {
        std::puts("Celda::avisar");
        al_dia = false;
    }
};
// endregion

// region: molde
void cambiar(Observador* quien) { quien->avisar(); }

int main() {
    Celda celda;
    cambiar(static_cast<Observador*>(&celda));
    cambiar(reinterpret_cast<Observador*>(&celda));
}
// endregion
