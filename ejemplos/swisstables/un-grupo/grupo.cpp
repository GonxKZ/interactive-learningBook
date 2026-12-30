#include <cstdio>

#include "suiza.hpp"

void escribir(const char* que, const Dieciseis& d) {
    std::printf("%-22s", que);
    for (std::int8_t b : d.bytes) std::printf(" %02x", static_cast<unsigned>(b) & 0xff);
    std::puts("");
}

void escribir(const char* que, unsigned mascara) {
    std::printf("%-22s", que);
    for (int i = 0; i < 16; ++i) std::printf("  %u", mascara >> i & 1);
    std::puts("");
}

int main() {
    // region: llenar
    Suiza<> t(16);
    for (u64 k = 1; k <= 11; ++k) t.colocar({k, k * k});
    // endregion
    escribir("bytes de control", t.control[0]);

    // region: comparar
    auto mirar = [&](u64 k) {
        const std::int8_t buscado = h2(mezclar(k));
        std::printf("\nla clave %lu tiene H2 = %02x\n", k, static_cast<unsigned>(buscado));
        escribir("  casillas iguales", t.grupo(0).iguales_a(buscado));
    };
    // endregion
    mirar(7);
    // Una clave que no está y cuyo H2 coincide con el de otra.
    u64 otra = 12;
    while (t.grupo(0).iguales_a(h2(mezclar(otra))) == 0) ++otra;
    mirar(otra);
    std::puts("");
    escribir("casillas vacías", t.grupo(0).iguales_a(vacia));
}
