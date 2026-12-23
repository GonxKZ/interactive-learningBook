#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <vector>

#include "radix.hpp"

// region: al-reves
// Los cuatro bytes del número, del que más pesa al que menos. Así se ordenan como el número.
std::string bytes(std::uint32_t n) {
    std::string s;
    for (int b = 24; b >= 0; b -= 8) s.push_back(char(n >> b));
    return s;
}
// endregion

using Cuenta = std::array<std::size_t, 4>;

void contar(Enlace& e, Cuenta& c) {
    const auto* n = std::get_if<std::unique_ptr<Nodo>>(&e);
    if (!n) return;
    ++c[(*n)->hijos.index()];
    std::visit([&](auto& h) { h.cada_uno([&](std::uint8_t, Enlace& hijo) { contar(hijo, c); }); }, (*n)->hijos);
}

void fila(const char* nombre, const std::vector<std::string>& claves) {
    Enlace raiz;
    for (const auto& c : claves) insertar(raiz, c);
    double mirados = 0;
    for (const auto& c : claves) {
        const int nodos = buscar(raiz, c);
        if (!nodos) {
            std::puts("MAL");
            std::exit(1);
        }
        mirados += nodos;
    }
    Cuenta c{};
    contar(raiz, c);
    // Lo que ocupa cada clase según Leis, Kemper y Neumann, con una cabecera de 16 bytes.
    const std::size_t cuatro_clases = c[0] * 52 + c[1] * 160 + c[2] * 656 + c[3] * 2064;
    // Con una sola clase, sin saltos y sin parar antes hay un nodo por cada principio distinto.
    std::set<std::string_view> principios;
    for (const auto& s : claves)
        for (std::size_t d = 0; d < s.size(); ++d) principios.insert(std::string_view(s).substr(0, d));
    const double n = double(claves.size());
    std::printf("%-9s %7zu %6zu %6zu %6zu %10.1f %13.1f %14.1f\n", nombre, c[0], c[1], c[2], c[3], mirados / n,
                double(cuatro_clases) / n, double(principios.size() * 2064) / n);
}

int main() {
    std::mt19937 azar(2013);
    std::vector<std::string> seguidas, revueltas, rutas;
    std::set<std::uint32_t> vistas;
    while (vistas.size() < 100'000) vistas.insert(std::uint32_t(azar()));
    for (std::uint32_t i = 0; i < 100'000; ++i) seguidas.push_back(bytes(i));
    for (std::uint32_t i : vistas) revueltas.push_back(bytes(i));
    for (int i = 0; i < 100'000; ++i)
        rutas.push_back("/biblioteca/sala-" + std::to_string(i % 40) + "/estante-" + std::to_string(i / 40 % 50) +
                        "/libro-" + std::to_string(i / 2000) + '\0');
    std::puts("                nodos de hasta           nodos por     bytes por clave en los nodos");
    std::puts("claves          4     16     48    256    búsqueda  cuatro clases  todos de 256");
    fila("seguidas", seguidas);
    fila("al azar", revueltas);
    fila("rutas", rutas);
}
