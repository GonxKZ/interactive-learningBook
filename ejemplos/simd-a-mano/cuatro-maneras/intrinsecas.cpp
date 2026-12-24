#include <immintrin.h>

// region: suma
float suma(const float* v, int n) {
    __m512 totales = _mm512_setzero_ps();
    int i = 0;
    for (; i + 16 <= n; i += 16)
        totales = _mm512_add_ps(totales, _mm512_loadu_ps(v + i));
    const __mmask16 resto = (1u << (n - i)) - 1;
    totales = _mm512_add_ps(totales, _mm512_maskz_loadu_ps(resto, v + i));
    return _mm512_reduce_add_ps(totales);
}
// endregion
