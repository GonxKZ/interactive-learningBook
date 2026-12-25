#include <cstdint>
#include <immintrin.h>
#include <initializer_list>

// region: con-switch
void con_switch(const char* v, int bloques, std::uint64_t* marcas) {
    for (int b = 0; b < bloques; ++b, v += 64) {
        std::uint64_t marca = 0;
        for (int i = 0; i < 64; ++i)
            switch (v[i]) {
                case '{': case '}': case '[': case ']': case ':': case ',':
                    marca |= std::uint64_t{1} << i;
            }
        marcas[b] = marca;
    }
}
// endregion

// region: con-tabla
constexpr auto estructurales = [] {
    struct { bool es[256]{}; } tabla;
    for (unsigned char c : {'{', '}', '[', ']', ':', ','}) tabla.es[c] = true;
    return tabla;
}();

void con_tabla(const char* v, int bloques, std::uint64_t* marcas) {
    for (int b = 0; b < bloques; ++b, v += 64) {
        std::uint64_t marca = 0;
        for (int i = 0; i < 64; ++i)
            marca |= std::uint64_t{estructurales.es[static_cast<unsigned char>(v[i])]} << i;
        marcas[b] = marca;
    }
}
// endregion

// region: seis-comparaciones
void con_seis_comparaciones(const char* v, int bloques, std::uint64_t* marcas) {
    for (int b = 0; b < bloques; ++b, v += 64) {
        const __m512i bytes = _mm512_loadu_si512(v);
        std::uint64_t marca = 0;
#pragma GCC unroll 6
        for (char c : {'{', '}', '[', ']', ':', ','}) marca |= _mm512_cmpeq_epi8_mask(bytes, _mm512_set1_epi8(c));
        marcas[b] = marca;
    }
}
// endregion

// region: medios-bytes
void con_medios_bytes(const char* v, int bloques, std::uint64_t* marcas) {
    // El 1 es la coma, el 2 son los dos puntos y el 4, los corchetes y las llaves.
    const __m512i de_abajo = _mm512_broadcast_i32x4(_mm_setr_epi8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 1, 4, 0, 0));
    const __m512i de_arriba = _mm512_broadcast_i32x4(_mm_setr_epi8(0, 0, 1, 2, 0, 4, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0));
    const __m512i cuatro_bits = _mm512_set1_epi8(0x0f);
    for (int b = 0; b < bloques; ++b, v += 64) {
        const __m512i bytes = _mm512_loadu_si512(v);
        const __m512i abajo = _mm512_and_si512(bytes, cuatro_bits);
        const __m512i arriba = _mm512_and_si512(_mm512_srli_epi16(bytes, 4), cuatro_bits);
        marcas[b] = _mm512_test_epi8_mask(_mm512_shuffle_epi8(de_abajo, abajo),
                                          _mm512_shuffle_epi8(de_arriba, arriba));
    }
}
// endregion
