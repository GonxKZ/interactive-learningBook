#include <algorithm>
#include <cstdio>
#include <span>

#include "medir.hpp"
#include "tablas.hpp"

double ciclos_por_busqueda(const Cuco& t, const std::vector<u64>& claves) {
    const std::span todas(claves);
    for (u64 k : todas.first(60'000)) usar(t.buscar(k));
    const u64 antes = ciclos();
    for (u64 k : todas.subspan(60'000)) {
        usar(t.buscar(k));
        asm volatile("lfence");
    }
    return double(ciclos() - antes) / double(todas.size() - 60'000);
}

int main() {
    fijar();
    std::puts("ciclos por búsqueda en la tabla cuco, al 45 %");
    std::puts("             1 MiB   64 MiB");
    struct Lote {
        const char* nombre;
        double ciclos[2] = {1e9, 1e9};
    };
    Lote lotes[4] = {{"en la primera"}, {"en la segunda"}, {"mezcladas"}, {"no están"}};
    for (int cual = 0; cual < 2; ++cual) {
        const unsigned bits = cual == 0 ? 16 : 22;
        Cuco t(bits);
        std::mt19937_64 azar(2026);
        std::vector<u64> dentro((std::size_t{1} << bits) * 45 / 100);
        for (u64& k : dentro) k = azar();
        for (u64 k : dentro) t.poner(k, 1);

        // region: lotes
        const std::size_t n = 80'000;
        std::vector<u64> primera, segunda, mezcladas, fuera;
        while (mezcladas.size() < n) mezcladas.push_back(dentro[azar() % dentro.size()]);
        while (fuera.size() < n) fuera.push_back(azar());
        while (primera.size() < n || segunda.size() < n) {
            const u64 k = dentro[azar() % dentro.size()];
            (t.t[0][t.suya(k, 0)].clave == k ? primera : segunda).push_back(k);
        }
        // endregion
        primera.resize(n);
        segunda.resize(n);
        for (int tanda = 0; tanda < 25; ++tanda) {
            const std::vector<u64>* claves[4] = {&primera, &segunda, &mezcladas, &fuera};
            for (int j = 0; j < 4; ++j)
                lotes[j].ciclos[cual] = std::min(lotes[j].ciclos[cual], ciclos_por_busqueda(t, *claves[j]));
        }
    }
    for (const Lote& l : lotes) std::printf("%-14s %4.0f %8.0f\n", l.nombre, l.ciclos[0], l.ciclos[1]);
}
