#include <bit>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <immintrin.h>

using Marcas = std::uint64_t;

// region: iguales
Marcas iguales(__m512i bytes, char c) { return _mm512_cmpeq_epi8_mask(bytes, _mm512_set1_epi8(c)); }
// endregion

// region: escapados
// Los bytes que van detrás de una barra invertida que cuenta. En «\\» la segunda barra es una letra más.
Marcas escapados(Marcas barras) {
    Marcas salen = 0;
    while (barras != 0) {
        const Marcas siguiente = (barras & -barras) << 1;
        salen |= siguiente;
        barras &= ~(siguiente | siguiente >> 1);
    }
    return salen;
}
// endregion

// region: dentro
// De una comilla a la siguiente, unos. Multiplicar por todo unos sin llevar nada es ir haciendo el o exclusivo.
Marcas dentro_de_comillas(Marcas comillas) {
    const __m128i a = _mm_set_epi64x(0, comillas), todo_unos = _mm_set1_epi8(-1);
    return _mm_cvtsi128_si64(_mm_clmulepi64_si128(a, todo_unos, 0));
}
// endregion

Marcas estructurales(__m512i bytes) {
    const __m512i de_abajo = _mm512_broadcast_i32x4(_mm_setr_epi8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 1, 4, 0, 0));
    const __m512i de_arriba = _mm512_broadcast_i32x4(_mm_setr_epi8(0, 0, 1, 2, 0, 4, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0));
    const __m512i cuatro_bits = _mm512_set1_epi8(0x0f);
    const __m512i abajo = _mm512_and_si512(bytes, cuatro_bits);
    const __m512i arriba = _mm512_and_si512(_mm512_srli_epi16(bytes, 4), cuatro_bits);
    return _mm512_test_epi8_mask(_mm512_shuffle_epi8(de_abajo, abajo), _mm512_shuffle_epi8(de_arriba, arriba));
}

// region: posiciones
int posiciones(Marcas marcas, int* sale) {
    int cuantas = 0;
    for (; marcas != 0; marcas &= marcas - 1) sale[cuantas++] = std::countr_zero(marcas);
    return cuantas;
}
// endregion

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
    const int cuantas = posiciones(fuera | comillas, donde);
    std::printf("\níndice:");
    for (int k = 0; k < cuantas; ++k) std::printf(" %d", donde[k]);
    std::printf("\n");
}
