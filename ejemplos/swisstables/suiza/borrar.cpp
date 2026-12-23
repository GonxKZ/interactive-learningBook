#include <algorithm>
#include <cstdio>
#include <random>

#include "suiza.hpp"

// region: relevar
// En cada relevo sale la clave más antigua y entra una nueva.
void relevar(int dieciseisavos) {
    const std::size_t casillas = 1u << 16;
    Suiza<> t(casillas);
    std::mt19937_64 azar(2026);
    std::vector<u64> claves(casillas * static_cast<unsigned>(dieciseisavos) / 16);
    for (u64& k : claves) t.colocar({k = azar(), 1});

    const std::size_t relevos = 100'000;
    long con_lapida = 0, rehechas = 0;
    for (std::size_t i = 0; i < relevos; ++i) {
        u64& vieja = claves[i % claves.size()];
        const std::size_t antes = t.lapidas;
        t.quitar(vieja);
        con_lapida += t.lapidas != antes;
        if (t.llena()) {
            t.rehacer(casillas);
            ++rehechas;
        }
        t.colocar({vieja = azar(), 1});
    }
    Suiza<>::Cuenta no;
    for (int j = 0; j < 100'000; ++j) t.contar(azar(), no);
    std::printf("%.4f %19.1f %% %14ld %19zu %18.2f\n", dieciseisavos / 16.0,
                100.0 * double(con_lapida) / double(relevos), rehechas, t.lapidas, double(no.grupos) / 100'000);
}
// endregion

int main() {
    std::puts("cien mil relevos en 65536 casillas");
    std::puts("carga     borrados con lápida   veces rehecha   lápidas al final   grupos por fallo");
    for (int d : {7, 10, 12, 13}) relevar(d);
}
