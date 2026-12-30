#include "lsm.hpp"
#include <print>
#include <random>

// region: recorrer
// Las entradas con desde <= clave < hasta, de menor a mayor.
std::vector<Entrada> recorre(const Lsm& lsm, Clave desde, Clave hasta) {
    std::map<Clave, Valor> junto;
    const auto fin = lsm.memtable.lower_bound(hasta);
    junto.insert(lsm.memtable.lower_bound(desde), fin);

    for (const auto& nivel : lsm.niveles)
        for (const Tabla& t : nivel) {
            const auto sigue = std::ranges::upper_bound(t.indice, desde);
            std::size_t b = sigue - t.indice.begin();
            if (b > 0) --b;
            for (; b < t.indice.size() && t.indice[b] < hasta; ++b)
                for (const auto& [clave, valor] : lee_bloque(t, b))
                    if (desde <= clave && clave < hasta)
                        junto.insert({clave, valor});
        }

    std::vector<Entrada> quedan;
    for (const auto& [clave, valor] : junto)
        if (valor != BORRADA) quedan.push_back({clave, valor});
    return quedan;
}
// endregion

int main() {
    constexpr Clave CUENTAS = 20'000;
    for (auto politica : {Politica::niveles, Politica::tamanos}) {
        std::mt19937_64 azar(1995);
        Lsm lsm(politica, 16'384);
        for (Clave hora = 0; hora < 1'000'000; ++hora)
            lsm.pon((azar() % CUENTAS) << 32 | hora, 1);

        bloques.leidos = 0;
        std::size_t hallados = 0;
        for (Clave cuenta = 0; cuenta < 1000; ++cuenta)
            hallados +=
                recorre(lsm, cuenta << 32, (cuenta + 1) << 32).size();
        const bool niveles = politica == Politica::niveles;
        std::println("por {}: {} movimientos por cuenta, "
                     "{:.1f} bloques por consulta",
                     niveles ? "niveles" : "tamaños", hallados / 1000,
                     bloques.leidos / 1000.0);
    }
}
