#include <cstdio>
#include <cstdlib>

struct Nodo {
    virtual ~Nodo() = default;
};
struct Observador {
    virtual ~Observador() = default;
};

// region: cadena
template <int N>
struct Nivel : Nivel<N - 1> {};

template <>
struct Nivel<0> : Nodo {};
// endregion

int main(int, char** palabras) {
    Nivel<1> uno;
    Nivel<2> dos;
    Nivel<4> cuatro;
    Nivel<8> ocho;
    Nivel<16> dieciseis;
    Nodo* nodos[] = {nullptr, &uno, &dos, &cuatro, &ocho, &dieciseis};
    Nodo* nodo = nodos[std::atoi(palabras[1])];
    int suma = 0;
    for (int i = 0; i < 100'000; ++i) suma += dynamic_cast<Observador*>(nodo) != nullptr;
    std::printf("%d\n", suma);
}
