#include <cstdio>
#include <random>

#include "suiza.hpp"

constexpr unsigned bits = 20;
constexpr std::size_t casillas = std::size_t{1} << bits;

// region: lineal
// Claves que compara el sondeo lineal en una tabla con las mismas claves.
struct Lineal {
    std::vector<u64> t = std::vector<u64>(casillas);  // el 0 es «vacía»

    void poner(u64 k) { t[hueco_o_clave(k).first] = k; }

    std::pair<std::size_t, long> hueco_o_clave(u64 k) const {
        std::size_t i = mezclar(k) % casillas;
        long comparadas = 0;
        for (; t[i] != 0; i = (i + 1) % casillas) {
            ++comparadas;
            if (t[i] == k) break;
        }
        return {i, comparadas};
    }
};
// endregion

int main() {
    std::puts("                      si está                si no está        grupos");
    std::puts("carga             claves    grupos       claves    grupos      llenos");
    for (int dieciseisavos : {7, 12, 14}) {
        const std::size_t n = casillas * static_cast<unsigned>(dieciseisavos) / 16;
        std::mt19937_64 azar(2026);
        std::vector<u64> dentro(n);
        for (u64& k : dentro) k = azar();
        Suiza<> suiza(casillas);
        Lineal lineal;
        for (u64 k : dentro) {
            suiza.colocar({k, 1});
            lineal.poner(k);
        }
        Suiza<>::Cuenta si, no;
        double lineal_si = 0, lineal_no = 0;
        for (u64 k : dentro) {
            suiza.contar(k, si);
            lineal_si += double(lineal.hueco_o_clave(k).second);
        }
        const int fuera = 1'000'000;
        for (int j = 0; j < fuera; ++j) {
            const u64 k = azar();
            suiza.contar(k, no);
            lineal_no += double(lineal.hueco_o_clave(k).second);
        }
        const double carga = dieciseisavos / 16.0, de = double(n);
        std::printf("%.4f lineal   %8.2f %9s %12.2f %9s\n", carga, lineal_si / de, "-", lineal_no / fuera, "-");
        std::size_t llenos = 0;
        for (std::size_t g = 0; g < casillas / 16; ++g) llenos += suiza.grupo(g).iguales_a(vacia) == 0;
        std::printf("%.4f suiza    %8.2f %9.2f %12.2f %9.2f %9.1f %%\n", carga, double(si.claves) / de,
                    double(si.grupos) / de, double(no.claves) / fuera, double(no.grupos) / fuera,
                    1600.0 * double(llenos) / double(casillas));
    }
}
