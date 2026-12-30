#include <cstdint>
#include <immintrin.h>

unsigned coinciden(const std::int8_t* control, std::int8_t h2) {
    const __m128i grupo = _mm_loadu_si128(reinterpret_cast<const __m128i*>(control));
    const __m128i buscado = _mm_set1_epi8(h2);
    const __m128i iguales = _mm_cmpeq_epi8(buscado, grupo);
    return static_cast<unsigned>(_mm_movemask_epi8(iguales));
}
