#include <bit>
#include <immintrin.h>

// region: con-salto
int con_salto(int* __restrict__ sale, const int* v, int n, int tope) {
    int cuantos = 0;
    for (int i = 0; i < n; ++i)
        if (v[i] < tope) sale[cuantos++] = v[i];
    return cuantos;
}
// endregion

// region: sin-salto
int sin_salto(int* __restrict__ sale, const int* v, int n, int tope) {
    int cuantos = 0;
    for (int i = 0; i < n; ++i) {
        sale[cuantos] = v[i];
        cuantos += v[i] < tope;
    }
    return cuantos;
}
// endregion

// region: comprimir
int comprimiendo(int* __restrict__ sale, const int* v, int n, int tope) {
    const __m512i topes = _mm512_set1_epi32(tope);
    int cuantos = 0;
    for (int i = 0; i < n; i += 16) {
        const __mmask16 hay = n - i < 16 ? (1u << (n - i)) - 1 : 0xffff;
        const __m512i dieciseis = _mm512_maskz_loadu_epi32(hay, v + i);
        const __mmask16 valen = _mm512_mask_cmplt_epi32_mask(hay, dieciseis, topes);
        const __m512i juntos = _mm512_maskz_compress_epi32(valen, dieciseis);
        const int nuevos = std::popcount(static_cast<unsigned>(valen));
        _mm512_mask_storeu_epi32(sale + cuantos, (1u << nuevos) - 1, juntos);
        cuantos += nuevos;
    }
    return cuantos;
}
// endregion

// region: a-memoria
int comprimiendo_a_memoria(int* __restrict__ sale, const int* v, int n, int tope) {
    const __m512i topes = _mm512_set1_epi32(tope);
    int cuantos = 0;
    for (int i = 0; i < n; i += 16) {
        const __mmask16 hay = n - i < 16 ? (1u << (n - i)) - 1 : 0xffff;
        const __m512i dieciseis = _mm512_maskz_loadu_epi32(hay, v + i);
        const __mmask16 valen = _mm512_mask_cmplt_epi32_mask(hay, dieciseis, topes);
        _mm512_mask_compressstoreu_epi32(sale + cuantos, valen, dieciseis);
        cuantos += std::popcount(static_cast<unsigned>(valen));
    }
    return cuantos;
}
// endregion
