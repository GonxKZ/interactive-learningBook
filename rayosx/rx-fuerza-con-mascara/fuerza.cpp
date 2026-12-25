#include <immintrin.h>

struct Suma {
    __m512 x, y;
};

Suma empujar(Suma suma, __m512 xi, __m512 yi, __m512i cuales, __mmask16 usados,
             const float* x, const float* y, int desde, int hasta) {
    const __m512 uno = _mm512_set1_ps(1.0f), rigidez = _mm512_set1_ps(64.0f);
    for (int j = desde; j < hasta; ++j) {
        __m512 dx = _mm512_sub_ps(xi, _mm512_set1_ps(x[j]));
        __m512 dy = _mm512_sub_ps(yi, _mm512_set1_ps(y[j]));
        __m512 r2 = _mm512_add_ps(_mm512_mul_ps(dx, dx), _mm512_mul_ps(dy, dy));
        __mmask16 cerca = _mm512_mask_cmp_ps_mask(usados, r2, uno, _CMP_LT_OQ);
        cerca = _mm512_mask_cmpneq_epi32_mask(cerca, cuales, _mm512_set1_epi32(j));
        __m512 w = _mm512_sub_ps(uno, r2);
        __m512 f = _mm512_mul_ps(_mm512_mul_ps(rigidez, w), w);
        suma.x = _mm512_mask_add_ps(suma.x, cerca, suma.x, _mm512_mul_ps(f, dx));
        suma.y = _mm512_mask_add_ps(suma.y, cerca, suma.y, _mm512_mul_ps(f, dy));
    }
    return suma;
}
