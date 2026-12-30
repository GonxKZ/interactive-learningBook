#include <array>
#include <print>
#include <vector>

constexpr int PISOS = 3;
struct Nodo {
    int clave;
    std::array<Nodo*, PISOS> sigue{};
};

// region: buscar
bool esta(Nodo* cabeza, int clave) {
    Nodo* aqui = cabeza;
    for (int piso = PISOS - 1; piso >= 0; --piso)
        while (aqui->sigue[piso] && aqui->sigue[piso]->clave <= clave)
            aqui = aqui->sigue[piso];
    return aqui->clave == clave;
}
// endregion

// region: enlazar
void enlaza(Nodo* cabeza, Nodo* nuevo, int piso) {
    Nodo* antes = cabeza;
    while (antes->sigue[piso] && antes->sigue[piso]->clave < nuevo->clave)
        antes = antes->sigue[piso];
    nuevo->sigue[piso] = antes->sigue[piso];
    antes->sigue[piso] = nuevo;
}
// endregion

// Mete el 15 enlazando los pisos en el orden que se le diga. Después de
// cada uno llega un lector y busca todas las claves.
void prueba(const char* como, std::array<int, PISOS> orden) {
    Nodo cabeza{-1};
    std::vector<Nodo> nodos{{10}, {20}, {30}, {40}};
    const std::array hasta{0, 0, 1, 2};  // el piso más alto de cada uno
    for (int i = 0; i < 4; ++i)
        for (int piso = 0; piso <= hasta[i]; ++piso)
            enlaza(&cabeza, &nodos[i], piso);

    std::println("{}", como);
    Nodo nuevo{15};
    for (int piso : orden) {
        enlaza(&cabeza, &nuevo, piso);
        std::print("  enlazado el piso {}, no encuentra:", piso);
        for (int clave : {10, 15, 20, 30, 40})
            if (!esta(&cabeza, clave)) std::print(" {}", clave);
        std::println("");
    }
}

int main() {
    prueba("de abajo arriba", {0, 1, 2});
    prueba("de arriba abajo", {2, 1, 0});
}
