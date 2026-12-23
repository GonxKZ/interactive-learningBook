#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <map>
#include <random>
#include <string>
#include <vector>

using Mapa = std::map<long, long>;

// region: apretados
// Los nodos que mira una búsqueda, repartidos por conjuntos de la caché. Devuelve los que hay en el más lleno.
std::size_t apretados(const Mapa& t, long clave, std::uintptr_t conjuntos) {
    std::map<std::uintptr_t, std::size_t> cuantos;
    std::size_t peor = 0;
    const std::_Rb_tree_node_base* fin = t.end()._M_node;
    for (const std::_Rb_tree_node_base* n = t.find(clave)._M_node; n != fin; n = n->_M_parent) {
        const auto linea = reinterpret_cast<std::uintptr_t>(n) / 64;
        peor = std::max(peor, ++cuantos[linea % conjuntos]);
    }
    return peor;
}
// endregion

int main() {
    const std::size_t n = std::size_t{1} << 20;
    std::mt19937_64 azar(2026);
    std::vector<long> claves(n);
    for (long& k : claves) k = long(azar() >> 1);
    Mapa revuelto, ordenado, con_huecos;
    for (long k : claves) revuelto.emplace(k, k);
    std::ranges::sort(claves);
    for (long k : claves) ordenado.emplace_hint(ordenado.end(), k, k);
    std::vector<std::string> huecos;  // cada ocho nodos se pide algo de otro tamaño
    huecos.reserve(n);
    for (std::size_t i = 0; i < n; ++i) {
        con_huecos.emplace_hint(con_huecos.end(), claves[i], claves[i]);
        if (i % 8 == 0) huecos.emplace_back(16 + azar() % 200, ' ');
    }
    std::puts("nodos de una búsqueda que caen en el mismo conjunto, de media");
    std::puts("                 de 64 conjuntos   de 2048");
    auto fila = [&](const char* nombre, const Mapa& t) {
        double en64 = 0, en2048 = 0;
        for (int i = 0; i < 10'000; ++i) {
            const long k = claves[azar() % n];
            en64 += double(apretados(t, k, 64));
            en2048 += double(apretados(t, k, 2048));
        }
        std::printf("%-16s %15.1f %9.1f\n", nombre, en64 / 10'000, en2048 / 10'000);
    };
    fila("revueltas", revuelto);
    fila("en orden", ordenado);
    fila("con huecos", con_huecos);
}
