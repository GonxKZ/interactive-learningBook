#include <cstdio>
#include <set>

#include "arbol-mas.hpp"

// region: mover
// Guarda la dirección del 50, mete otras claves y mira qué hay ahora en esa dirección.
template <class Conjunto, class Donde>
void probar(const char* nombre, Conjunto& t, Donde donde) {
    const int* cincuenta = donde(t, 50);
    std::printf("%-10s al guardar la dirección hay un %d", nombre, *cincuenta);
    for (int x : {45, 46, 47, 48}) t.insertar(x);
    std::printf(", después un %d, y el 50 está %s\n", *cincuenta,
                donde(t, 50) == cincuenta ? "donde estaba" : "en otro sitio");
}
// endregion

struct Binario {
    std::set<int> t;
    void insertar(int x) { t.insert(x); }
};

int main() {
    Binario binario;
    ArbolMas<64> mas;
    for (int x = 10; x <= 100; x += 10) {
        binario.insertar(x);
        mas.insertar(x);
    }
    probar("std::set", binario, [](const Binario& b, int x) { return &*b.t.find(x); });
    probar("árbol B+", mas, [](const ArbolMas<64>& a, int x) { return a.buscar(x); });
}
