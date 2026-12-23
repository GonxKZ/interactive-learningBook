#include <bit>
#include <immintrin.h>

int de_una_en_una(const char* v, int n, char busco) {
    int veces = 0;
    for (int i = 0; i < n; ++i) veces += v[i] == busco;
    return veces;
}

// region: primera
int primera(const char* v, int n, char busco) {
    const __m512i buscados = _mm512_set1_epi8(busco);
    int veces = 0;
    for (int i = 0; i < n; i += 64) {
        const __m512i bytes = _mm512_loadu_si512(v + i);
        veces += std::popcount(_mm512_cmpeq_epi8_mask(bytes, buscados));
    }
    return veces;
}
// endregion

// region: segunda
int segunda(const char* v, int n, char busco) {
    const __m512i buscados = _mm512_set1_epi8(busco);
    int veces = 0;
    for (int i = 0; i < n; i += 64) {
        const __mmask64 hay = n - i < 64 ? (1ull << (n - i)) - 1 : ~0ull;
        const __m512i bytes = _mm512_loadu_si512(v + i);
        veces += std::popcount(_mm512_mask_cmpeq_epi8_mask(hay, bytes, buscados));
    }
    return veces;
}
// endregion

// region: tercera
int tercera(const char* v, int n, char busco) {
    const __m512i buscados = _mm512_set1_epi8(busco);
    int veces = 0;
    for (int i = 0; i < n; i += 64) {
        const __mmask64 hay = n - i < 64 ? (1ull << (n - i)) - 1 : ~0ull;
        const __m512i bytes = _mm512_maskz_loadu_epi8(hay, v + i);
        veces += std::popcount(_mm512_mask_cmpeq_epi8_mask(hay, bytes, buscados));
    }
    return veces;
}
// endregion
