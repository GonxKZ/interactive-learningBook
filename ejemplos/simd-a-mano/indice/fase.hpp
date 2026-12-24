#pragma once
#include <bit>
#include <cstdint>
#include <immintrin.h>

using Marcas = std::uint64_t;

// region: iguales
inline Marcas iguales(__m512i bytes, char c) { return _mm512_cmpeq_epi8_mask(bytes, _mm512_set1_epi8(c)); }
// endregion

// region: escapados
// Los bytes que van detrás de una barra invertida. En «\\» la segunda es una letra más, y no cuenta como barra.
inline Marcas escapados(Marcas barras) {
    Marcas letras = 0;
    while (barras != 0) {
        const Marcas detras = (barras & -barras) << 1;
        letras |= detras;
        barras &= barras - 1;
        barras &= ~detras;
    }
    return letras;
}
// endregion

// region: dentro
// De una comilla a la siguiente, unos. Multiplicar por todo unos sin llevar nada es ir haciendo el o exclusivo.
inline Marcas dentro_de_comillas(Marcas comillas) {
    const __m128i a = _mm_set_epi64x(0, comillas), todo_unos = _mm_set1_epi8(-1);
    return _mm_cvtsi128_si64(_mm_clmulepi64_si128(a, todo_unos, 0));
}
// endregion

inline Marcas estructurales(__m512i bytes) {
    const __m512i de_abajo = _mm512_broadcast_i32x4(_mm_setr_epi8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 1, 4, 0, 0));
    const __m512i de_arriba = _mm512_broadcast_i32x4(_mm_setr_epi8(0, 0, 1, 2, 0, 4, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0));
    const __m512i cuatro_bits = _mm512_set1_epi8(0x0f);
    const __m512i abajo = _mm512_and_si512(bytes, cuatro_bits);
    const __m512i arriba = _mm512_and_si512(_mm512_srli_epi16(bytes, 4), cuatro_bits);
    return _mm512_test_epi8_mask(_mm512_shuffle_epi8(de_abajo, abajo), _mm512_shuffle_epi8(de_arriba, arriba));
}

// region: posiciones
// El primer byte del trozo es el que hace el número «desde» del texto.
inline int posiciones(Marcas marcas, int desde, int* sale) {
    int cuantas = 0;
    for (; marcas != 0; marcas &= marcas - 1) sale[cuantas++] = desde + std::countr_zero(marcas);
    return cuantas;
}
// endregion
