// Coloca un millón de piezas, guardadas de una de tres maneras.
#include <algorithm>
#include <print>
#include <random>
#include <string_view>

#include "arbol.hpp"
#include "plana.hpp"

// Mil grupos dentro de la escena, con mil dibujos cada uno.
std::unique_ptr<Grupo> crea(bool revuelta) {
    auto escena = std::make_unique<Grupo>(0, 0);
    std::vector<std::unique_ptr<Nodo>> dibujos;
    for (int i = 0; i < 1'000'000; ++i)
        dibujos.push_back(std::make_unique<Dibujo>(i % 64, i % 48));
    std::vector<int> orden(dibujos.size());
    for (int i = 0; i < 1'000'000; ++i) orden[i] = i;
    // Quien edita una escena no crea las piezas en el orden del árbol.
    if (revuelta) std::ranges::shuffle(orden, std::mt19937{5});
    for (int g = 0; g < 1000; ++g) {
        auto grupo = std::make_unique<Grupo>(g, 2 * g);
        for (int k = 0; k < 1000; ++k)
            grupo->hijos.push_back(std::move(dibujos[orden[g * 1000 + k]]));
        escena->hijos.push_back(std::move(grupo));
    }
    return escena;
}

int aplana(const Nodo& n, int padre, std::vector<Pieza>& plana) {
    const auto* grupo = dynamic_cast<const Grupo*>(&n);
    const int yo = static_cast<int>(plana.size());
    plana.push_back({padre, n.x, n.y, grupo == nullptr});
    if (grupo)
        for (const auto& hijo : grupo->hijos) aplana(*hijo, yo, plana);
    return yo;
}

int main(int, char** argv) {
    const std::string_view cual = argv[1];
    const bool todo = std::string_view{argv[2]} == "todo";
    const auto escena = crea(cual != "objetos");
    std::vector<Pieza> plana;
    plana.reserve(1'001'001);
    aplana(*escena, -1, plana);
    std::vector<Punto> en_pantalla(plana.size());
    long suma = 0;
    if (todo)
        suma = cual == "array" ? coloca(plana, en_pantalla)
                               : escena->coloca(0, 0);
    if (todo) std::println("{}", suma);
}
