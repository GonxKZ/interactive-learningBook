#include <cstdint>
#include <cstdio>

// region: tablas
struct Tablas {
    std::uint8_t de_abajo[16]{}, de_arriba[16]{};

    // Mete un byte en una clase. Cada clase es un bit.
    constexpr void mete(unsigned char c, std::uint8_t clase) {
        de_abajo[c & 15] |= clase;
        de_arriba[c >> 4] |= clase;
    }
    constexpr std::uint8_t clase_de(unsigned char c) const { return de_abajo[c & 15] & de_arriba[c >> 4]; }
};

constexpr Tablas las_de_antes() {
    Tablas t;
    t.mete(',', 1);
    t.mete(':', 2);
    t.mete('[', 4), t.mete(']', 4), t.mete('{', 4), t.mete('}', 4);
    return t;
}
// endregion

void mira(const char* titulo, const Tablas& t) {
    std::printf("%-32s", titulo);
    for (int c = 0; c < 256; ++c)
        if (t.clase_de(c) != 0) std::printf(" %c", c);
    std::printf("\n");
}

int main() {
    // region: anade
    Tablas aparte = las_de_antes();
    aparte.mete('"', 8);
    aparte.mete('\\', 16);

    Tablas aprovechando = las_de_antes();
    aprovechando.mete('"', 8);
    aprovechando.mete('\\', 4);
    // endregion
    mira("como estaba", las_de_antes());
    mira("cada una en su clase", aparte);
    mira("la barra con los corchetes", aprovechando);
}
