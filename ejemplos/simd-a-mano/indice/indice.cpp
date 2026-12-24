#include "fase.hpp"
#include <cstdio>

void pinta(const char* titulo, Marcas m) {
    for (int i = 0; i < 64; ++i) std::putchar(m >> i & 1 ? '1' : '.');
    std::printf("  %s\n", titulo);
}

int main() {
    const char texto[65] = R"({"id":7,"pie":"a, \"b\": {c}","xs":[1,20,300],"ok":true}        )";
    static_assert(sizeof texto == 65);
    // region: primera-fase
    const __m512i bytes = _mm512_loadu_si512(texto);
    const Marcas comillas = iguales(bytes, '"') & ~escapados(iguales(bytes, '\\'));
    const Marcas dentro = dentro_de_comillas(comillas);
    const Marcas fuera = estructurales(bytes) & ~dentro;
    // endregion
    std::printf("%.64s\n", texto);
    pinta("estructurales", estructurales(bytes));
    pinta("comillas que cuentan", comillas);
    pinta("dentro de comillas", dentro);
    pinta("estructurales de verdad", fuera);
    int donde[64];
    const int cuantas = posiciones(fuera | comillas, 0, donde);
    std::printf("\níndice:");
    for (int k = 0; k < cuantas; ++k) std::printf(" %d", donde[k]);
    std::printf("\n");
}
