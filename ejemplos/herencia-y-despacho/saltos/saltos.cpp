#include <cstdio>
#include <memory>
#include <random>
#include <string_view>
#include <vector>

// region: nodos
struct Nodo {
    virtual double valor(double x) const = 0;
    virtual ~Nodo() = default;
};
struct Doble : Nodo { double valor(double x) const override { return 2 * x; } };
struct Mitad : Nodo { double valor(double x) const override { return x / 2; } };
struct Otro : Nodo { double valor(double x) const override { return x + 1; } };
struct Menos : Nodo { double valor(double x) const override { return x - 1; } };
// endregion

std::unique_ptr<Nodo> crear(unsigned cual) {
    switch (cual % 4) {
    case 0: return std::make_unique<Doble>();
    case 1: return std::make_unique<Mitad>();
    case 2: return std::make_unique<Otro>();
    default: return std::make_unique<Menos>();
    }
}

// region: bucle
[[gnu::noinline]] double recorrer(const std::vector<const Nodo*>& nodos) {
    double x = 1;
    for (const Nodo* nodo : nodos) x = nodo->valor(x);
    return x;
}
// endregion

// region: orden
int main(int cuantos, char** palabras) {
    std::string_view orden = cuantos > 1 ? palabras[1] : "iguales";
    std::unique_ptr<Nodo> tipos[] = {crear(0), crear(1), crear(2), crear(3)};
    std::minstd_rand azar(7);
    std::vector<const Nodo*> nodos;
    for (unsigned i = 0; i < 1'000'000; ++i) {
        unsigned cual = orden == "iguales" ? 0 : orden == "seguidos" ? i / 250'000 : azar() >> 16;
        nodos.push_back(tipos[cual % 4].get());
    }
    if (orden != "nada") std::printf("%d\n", recorrer(nodos) != 0);
}
// endregion
