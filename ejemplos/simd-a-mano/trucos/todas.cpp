#include <bit>
#include <cstdint>
#include <cstdio>

using Palabra = std::uint32_t;

// region: con-y-sin
constexpr Palabra unos = 0x01010101, altos = 0x80808080;
constexpr Palabra marca(Palabra x) { return (x - unos) & ~x & altos; }
constexpr Palabra marca_corta(Palabra x) { return (x - unos) & altos; }
// endregion

// Lo mismo, mirando los cuatro bytes de uno en uno.
constexpr Palabra marca_lenta(Palabra x) {
    Palabra sale = 0;
    for (int b = 0; b < 32; b += 8) sale |= Palabra{(x >> b & 0xff) == 0} << (b + 7);
    return sale;
}

int main() {
    std::uint64_t con_cero = 0, se_equivoca = 0, la_primera_mal = 0, sobra_alguna = 0, corta_mal = 0;
    Palabra x = 0;
    do {
        const Palabra bien = marca_lenta(x), m = marca(x);
        con_cero += bien != 0;
        se_equivoca += (m != 0) != (bien != 0);
        la_primera_mal += (m & -m) != (bien & -bien);
        sobra_alguna += m != bien;
        corta_mal += (marca_corta(x) != 0) != (bien != 0);
    } while (++x != 0);
    std::printf("palabras de 32 bits con algún byte a cero   %10llu\n", (unsigned long long)con_cero);
    std::printf("se equivoca al decir si hay alguno          %10llu\n", (unsigned long long)se_equivoca);
    std::printf("se equivoca al decir cuál es el primero     %10llu\n", (unsigned long long)la_primera_mal);
    std::printf("marca de más por encima del primero         %10llu\n", (unsigned long long)sobra_alguna);
    std::printf("sin el «& ~x», se equivoca                  %10llu\n", (unsigned long long)corta_mal);
}
