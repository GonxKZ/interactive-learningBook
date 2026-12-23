#include <cstdio>
#include <cstring>

// region: clases
struct Nodo {
    int linea = 1;
    virtual double valor() const { return 0; }
    virtual void escribir() const { std::puts("?"); }
    virtual ~Nodo() = default;
};

struct Variable : Nodo {
    int cual = 0;
    double valor() const override { return 4; }
};
// endregion

// region: mirar
const void* oculto(const Nodo& nodo) {
    const void* primero;
    std::memcpy(&primero, &nodo, sizeof primero);
    return primero;
}

int main() {
    Nodo base;
    Variable x, v;
    std::printf("Nodo mide %zu y Variable, %zu\n", sizeof(Nodo), sizeof(Variable));
    std::printf("dos variables, %s\n", oculto(x) == oculto(v) ? "el mismo puntero" : "distinto");
    std::printf("una variable y un nodo, %s\n", oculto(x) == oculto(base) ? "el mismo" : "distinto");
}
// endregion
