#include <cstdio>
#include <memory>
#include <span>

#include "medir.hpp"
#include "tablas.hpp"

// region: medir
// Las primeras 60 000 búsquedas solo sirven para llenar las cachés. En las otras 20 000,
// la `lfence` no deja empezar una hasta que ha terminado la anterior.
template <class Tabla>
double ciclos_por_busqueda(const Tabla& t, const std::vector<u64>& claves) {
    const auto [calentar, medir] = std::pair(std::span(claves).first(60'000), std::span(claves).subspan(60'000));
    for (u64 k : calentar) usar(t.buscar(k));
    const u64 antes = ciclos();
    for (u64 k : medir) {
        usar(t.buscar(k));
        asm volatile("lfence");
    }
    const u64 despues = ciclos();
    return double(despues - antes) / double(medir.size());
}
// endregion

// Lo que cuesta el bucle sin ninguna tabla.
struct Nada {
    static u64 buscar(u64 k) { return k; }
};

// Las cuatro tablas con la misma carga, y lo que se les va a preguntar.
struct Caso {
    unsigned bits;
    int carga;
    Listas listas;
    Lineal lineal;
    RobinHood robin;
    std::unique_ptr<Cuco> cuco;
    std::vector<u64> si, no;

    Caso(unsigned b, int c) : bits(b), carga(c), listas(b), lineal(b), robin(b), si(80'000), no(80'000) {
        std::mt19937_64 azar(2026);
        std::vector<u64> dentro((std::size_t{1} << bits) * static_cast<unsigned>(carga) / 100);
        for (u64& k : dentro) k = azar();
        for (u64& k : si) k = dentro[azar() % dentro.size()];
        for (u64& k : no) k = azar();
        if (carga < 50) cuco = std::make_unique<Cuco>(bits);
        for (u64 k : dentro) {
            listas.poner(k, 1);
            lineal.poner(k, 1);
            robin.poner(k, 1);
            if (cuco) cuco->poner(k, 1);
        }
    }

    void medir() const {
        auto fila = [&](const char* nombre, const auto& t) {
            std::printf("%d %d %s %.1f %.1f\n", 16 << bits >> 20, carga, nombre, ciclos_por_busqueda(t, si),
                        ciclos_por_busqueda(t, no));
        };
        fila("nada", Nada{});
        fila("unordered_map", listas);
        fila("lineal", lineal);
        fila("robin-hood", robin);
        if (cuco) fila("cuco", *cuco);
    }
};

int main() {
    fijar();
    std::vector<std::unique_ptr<Caso>> casos;
    for (unsigned bits : {16u, 22u})
        for (int carga : {45, 75, 90}) casos.push_back(std::make_unique<Caso>(bits, carga));
    for (int tanda = 0; tanda < 15; ++tanda)
        for (const auto& caso : casos) caso->medir();
}
