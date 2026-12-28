#include <immintrin.h>
#include <bit>
#include <cstdint>

// region: una-a-una
[[gnu::optimize("no-tree-vectorize")]]
std::uint64_t una_a_una(const std::uint64_t* v, int n) {
    std::uint64_t unos = 0;
#pragma GCC unroll 4
    for (int i = 0; i < n; ++i) unos += std::popcount(v[i]);
    return unos;
}
// endregion

// region: cuatro-totales
[[gnu::optimize("no-tree-vectorize")]]
std::uint64_t con_cuatro_totales(const std::uint64_t* v, int n) {
    std::uint64_t a = 0, b = 0, c = 0, d = 0;
    for (int i = 0; i < n; i += 4) {
        a += std::popcount(v[i]);
        b += std::popcount(v[i + 1]);
        c += std::popcount(v[i + 2]);
        d += std::popcount(v[i + 3]);
    }
    return a + b + c + d;
}
// endregion

// region: compilador
std::uint64_t el_compilador(const std::uint64_t* v, int n) {
    std::uint64_t unos = 0;
    for (int i = 0; i < n; ++i) unos += std::popcount(v[i]);
    return unos;
}
// endregion

// region: tabla
__m256i cuenta_por_mitades(__m256i v) {
    const __m256i tabla = _mm256_setr_epi8(0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4,
                                           0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4);
    const __m256i cuatro = _mm256_set1_epi8(0x0f);
    const __m256i bajos = _mm256_shuffle_epi8(tabla, _mm256_and_si256(v, cuatro));
    const __m256i altos = _mm256_shuffle_epi8(tabla, _mm256_and_si256(_mm256_srli_epi16(v, 4), cuatro));
    return _mm256_sad_epu8(_mm256_add_epi8(bajos, altos), _mm256_setzero_si256());
}

std::uint64_t con_tabla(const std::uint64_t* v, int n) {
    __m256i unos = _mm256_setzero_si256();
    for (int i = 0; i < n; i += 4)
        unos = _mm256_add_epi64(unos, cuenta_por_mitades(_mm256_loadu_si256((const __m256i*)(v + i))));
    alignas(32) std::uint64_t cuatro[4];
    _mm256_store_si256((__m256i*)cuatro, unos);
    return cuatro[0] + cuatro[1] + cuatro[2] + cuatro[3];
}
// endregion

// region: sumador
// Suma tres bits en cada columna. El resultado tiene dos: el de las unidades y el que se lleva.
void suma_tres(__m256i& llevo, __m256i& unidades, __m256i a, __m256i b, __m256i c) {
    const __m256i distintos = _mm256_xor_si256(a, b);
    llevo = _mm256_or_si256(_mm256_and_si256(a, b), _mm256_and_si256(distintos, c));
    unidades = _mm256_xor_si256(distintos, c);
}
// endregion

// region: harley-seal
std::uint64_t harley_seal(const std::uint64_t* v, int n) {
    const auto lee = [&](int i) { return _mm256_loadu_si256((const __m256i*)v + i); };
    __m256i total = _mm256_setzero_si256();
    __m256i unos = total, doses = total, cuatros = total, ochos = total;
    __m256i a2, b2, a4, b4, a8, b8, dieciseis;
    for (int i = 0; i < n / 4; i += 16) {
        suma_tres(a2, unos, unos, lee(i), lee(i + 1));
        suma_tres(b2, unos, unos, lee(i + 2), lee(i + 3));
        suma_tres(a4, doses, doses, a2, b2);
        suma_tres(a2, unos, unos, lee(i + 4), lee(i + 5));
        suma_tres(b2, unos, unos, lee(i + 6), lee(i + 7));
        suma_tres(b4, doses, doses, a2, b2);
        suma_tres(a8, cuatros, cuatros, a4, b4);
        suma_tres(a2, unos, unos, lee(i + 8), lee(i + 9));
        suma_tres(b2, unos, unos, lee(i + 10), lee(i + 11));
        suma_tres(a4, doses, doses, a2, b2);
        suma_tres(a2, unos, unos, lee(i + 12), lee(i + 13));
        suma_tres(b2, unos, unos, lee(i + 14), lee(i + 15));
        suma_tres(b4, doses, doses, a2, b2);
        suma_tres(b8, cuatros, cuatros, a4, b4);
        suma_tres(dieciseis, ochos, ochos, a8, b8);
        total = _mm256_add_epi64(total, cuenta_por_mitades(dieciseis));
    }
    total = _mm256_slli_epi64(total, 4);
    total = _mm256_add_epi64(total, _mm256_slli_epi64(cuenta_por_mitades(ochos), 3));
    total = _mm256_add_epi64(total, _mm256_slli_epi64(cuenta_por_mitades(cuatros), 2));
    total = _mm256_add_epi64(total, _mm256_slli_epi64(cuenta_por_mitades(doses), 1));
    total = _mm256_add_epi64(total, cuenta_por_mitades(unos));
    alignas(32) std::uint64_t cuatro[4];
    _mm256_store_si256((__m256i*)cuatro, total);
    return cuatro[0] + cuatro[1] + cuatro[2] + cuatro[3];
}
// endregion

// region: vpopcntq
[[gnu::target("avx512f,avx512vpopcntdq")]]
std::uint64_t con_vpopcntq(const std::uint64_t* v, int n) {
    __m512i a = _mm512_setzero_si512(), b = a;
    for (int i = 0; i < n; i += 16) {
        a = _mm512_add_epi64(a, _mm512_popcnt_epi64(_mm512_loadu_si512(v + i)));
        b = _mm512_add_epi64(b, _mm512_popcnt_epi64(_mm512_loadu_si512(v + i + 8)));
    }
    return _mm512_reduce_add_epi64(_mm512_add_epi64(a, b));
}
// endregion
