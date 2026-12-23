#pragma once

#include <immintrin.h>

#include <cstring>
#include <string_view>

// region: sse42
// Para patrones de hasta 16 letras.
inline std::size_t con_sse42(std::string_view texto, std::string_view patron) {
    char buscado[16] = {};
    std::memcpy(buscado, patron.data(), patron.size());
    const __m128i p = _mm_loadu_si128(reinterpret_cast<const __m128i*>(buscado));
    const int m = static_cast<int>(patron.size());
    std::size_t i = 0;
    while (i + 16 <= texto.size()) {
        const __m128i t = _mm_loadu_si128(reinterpret_cast<const __m128i*>(texto.data() + i));
        const int k = _mm_cmpestri(p, m, t, 16, _SIDD_UBYTE_OPS | _SIDD_CMP_EQUAL_ORDERED);
        if (k + m <= 16) return i + static_cast<std::size_t>(k);        // cabe entero
        i += static_cast<std::size_t>(k);        // 16 si no empieza ahí, o hasta donde empieza
    }
    const std::size_t resto = texto.substr(i).find(patron);
    return resto == texto.npos ? resto : i + resto;
}
// endregion
