// Cuántas líneas de caché distintas toca cada búsqueda. Son las mismas que en `sufijos.hpp` y
// `fm.hpp`, escritas otra vez para poder apuntar cada dirección.
#include <cstdint>
#include <cstdio>
#include <random>
#include <set>
#include <string>

#include "fm.hpp"

struct Apunte {
    std::set<std::uintptr_t> lineas;
    void mira(const void* donde) { lineas.insert(reinterpret_cast<std::uintptr_t>(donde) / 64); }
};

static std::size_t con_array(std::string_view texto, const Puestos& sa, std::string_view patron, Apunte& a) {
    const auto principio = [&](const std::uint32_t& i) {
        a.mira(&i);
        a.mira(&texto[i]);
        return texto.substr(i, patron.size());
    };
    return std::ranges::equal_range(sa, patron, {}, principio).size();
}

static std::size_t con_indice(const Indice& indice, std::string_view patron, Apunte& a) {
    std::size_t desde = 0, hasta = indice.filas;
    for (std::size_t k = patron.size(); k-- > 0 && desde < hasta;) {
        a.mira(&indice.ultima[desde / 192]);
        a.mira(&indice.ultima[hasta / 192]);
        desde = indice.salta(numero(patron[k]), desde);
        hasta = indice.salta(numero(patron[k]), hasta);
    }
    return hasta - desde;
}

int main() {
    std::mt19937 azar(10);
    std::printf("%10s %17s %10s\n", "letras", "array de sufijos", "índice FM");
    for (int doble = 14; doble <= 24; doble += 2) {
        std::string texto(std::size_t{1} << doble, ' ');
        for (char& c : texto) c = LETRAS[azar() % 4];
        const auto sa = doblando(texto);
        const Indice indice(texto, sa);
        std::size_t unas = 0, otras = 0;
        constexpr int VECES = 2'000;
        for (int vez = 0; vez < VECES; ++vez) {
            const std::string_view patron = std::string_view(texto).substr(azar() % (texto.size() - 20), 20);
            Apunte una, otra;
            if (con_array(texto, sa, patron, una) != con_indice(indice, patron, otra)) return 1;
            unas += una.lineas.size();
            otras += otra.lineas.size();
        }
        std::printf("%10zu %17.1f %10.1f\n", texto.size(), static_cast<double>(unas) / VECES,
                    static_cast<double>(otras) / VECES);
    }
}
