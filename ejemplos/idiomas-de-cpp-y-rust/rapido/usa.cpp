#include <array>
#include <cstdio>
#include <cstring>
#include <optional>
#include <random>

#include "contar.hpp"
#include "emisor.hpp"

// Mil sitios. En cada vuelta se elige uno, y si está vacío nace un emisor, y
// si no, muere el que había.
int main(int, char** argv) {
    static std::array<std::optional<Emisor>, 1000> sitios;
    const long antes = peticiones, vacio = bytes;
    std::mt19937 azar{2026};
    const int vueltas = std::strcmp(argv[1], "todo") == 0 ? 200'000 : 0;
    long nacen = 0, suma = 0;
    for (int i = 0; i < vueltas; ++i) {
        auto& sitio = sitios[azar() % sitios.size()];
        if (sitio) suma += sitio->vivas(), sitio.reset();
        else sitio.emplace(), ++nacen;
    }
    long quedan = 0;
    for (const auto& sitio : sitios) quedan += sitio.has_value();
    std::printf("%ld %ld %ld %ld %ld\n", nacen, peticiones - antes, quedan, bytes - vacio, suma);
}
