#include <cstdint>
#include <cstdio>
#include <random>
#include <unordered_set>
#include <vector>

using Clave = std::uint64_t;

// region: contar
long comparadas = 0;

struct Iguales {
    bool operator()(Clave a, Clave b) const {
        ++comparadas;
        return a == b;
    }
};

using Tabla = std::unordered_set<Clave, std::hash<Clave>, Iguales>;
// endregion

// region: buscar
double media(const std::vector<Clave>& claves) {
    const Tabla tabla(claves.begin(), claves.end());
    comparadas = 0;
    std::size_t encontradas = 0;
    for (Clave c : claves) encontradas += tabla.count(c);
    if (encontradas != claves.size()) std::puts("falta alguna");
    std::printf("%7zu claves en %7zu casillas: ", claves.size(), tabla.bucket_count());
    return double(comparadas) / double(claves.size());
}
// endregion

std::vector<Clave> al_azar(std::size_t n) {
    std::mt19937_64 azar(2026);
    std::vector<Clave> claves(n);
    for (Clave& c : claves) c = azar();
    return claves;
}

// region: elegidas
// Todas dan resto 0 al dividir entre el número de casillas.
std::vector<Clave> elegidas(std::size_t n) {
    const auto claves = al_azar(n);
    const Clave casillas = Tabla(claves.begin(), claves.end()).bucket_count();
    std::vector<Clave> malas(n);
    for (std::size_t i = 0; i < n; ++i) malas[i] = i * casillas;
    return malas;
}
// endregion

int main(int argc, char**) {
    if (argc == 1) {
        for (std::size_t n : {1'000u, 20'000u, 1'000'000u})
            std::printf("%8.2f comparadas por búsqueda\n", media(al_azar(n)));
    } else {
        std::printf("%8.2f comparadas por búsqueda\n", media(elegidas(20'000)));
    }
}
