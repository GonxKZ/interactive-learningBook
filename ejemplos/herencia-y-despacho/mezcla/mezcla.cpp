#include <cstdio>

struct Nodo {
    virtual ~Nodo() = default;
};
struct Numero : Nodo {};

// region: visores
struct Visor {
    virtual void ver(const Nodo&) const { std::puts("Visor, un nodo"); }
    virtual void ver(const Numero&) const { std::puts("Visor, un número"); }
    virtual ~Visor() = default;
};

struct Color : Visor {
    void ver(const Nodo&) const override { std::puts("Color, un nodo"); }
    void ver(const Numero&) const override { std::puts("Color, un número"); }
};
// endregion

int main() {
    // region: usar
    Numero dos;
    Color color;
    const Nodo& nodo = dos;
    const Visor& visor = color;
    visor.ver(nodo);
    // endregion
#ifdef TODAS
    visor.ver(dos);
    Visor().ver(nodo);
#endif
}
