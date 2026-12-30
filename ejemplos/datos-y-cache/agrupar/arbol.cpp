#include <algorithm>
#include <cstdint>
#include <numeric>
#include <print>
#include <random>
#include <set>
#include <string_view>
#include <vector>

// Un árbol perfecto. El nodo n tiene por hijos el 2n y el 2n+1.
constexpr int NIVELES = 20;
constexpr std::uint32_t NODOS = (1u << NIVELES) - 1;
constexpr std::size_t POR_LINEA = 3; // nodos de 20 bytes

// En qué línea cae cada nodo, según cómo se coloquen.
using Lineas = std::vector<std::uint32_t>;

Lineas seguidos(const std::vector<std::uint32_t> &orden) {
    Lineas linea(NODOS + 1);
    for (std::size_t i = 0; i < orden.size(); i += 1)
        linea[orden[i]] = i / POR_LINEA;
    return linea;
}

// region: grupos
// Cada nodo de un nivel par se guarda con sus dos hijos.
Lineas con_sus_hijos() {
    Lineas linea(NODOS + 1);
    std::uint32_t siguiente = 0;
    for (int nivel = 0; nivel < NIVELES; nivel += 2)
        for (std::uint32_t n = 1u << nivel; n < 2u << nivel; n += 1) {
            linea[n] = linea[2 * n] = linea[2 * n + 1] = siguiente;
            siguiente += 1;
        }
    return linea;
}
// endregion

void busca(std::string_view nombre, const Lineas &linea) {
    std::mt19937 azar(2026);
    constexpr int busquedas = 100'000;
    long total = 0;
    for (int b = 0; b < busquedas; b += 1) {
        constexpr std::uint32_t hojas = 1u << (NIVELES - 1);
        std::set<std::uint32_t> tocadas;
        for (std::uint32_t n = hojas + azar() % hojas; n > 0; n /= 2)
            tocadas.insert(linea[n]);
        total += tocadas.size();
    }
    std::println("{:22} {:5.1f} líneas por búsqueda", nombre,
                 static_cast<double>(total) / busquedas);
}

int main() {
    std::vector<std::uint32_t> orden(NODOS);
    std::iota(orden.begin(), orden.end(), 1);
    busca("por niveles", seguidos(orden));
    std::shuffle(orden.begin(), orden.end(), std::mt19937(1));
    busca("como fueron naciendo", seguidos(orden));
    busca("cada uno con sus hijos", con_sus_hijos());
}
