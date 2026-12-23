#include <immintrin.h>

#include <cstddef>
#include <cstring>

// Cuántas veces sale un patrón de 16 letras. `n` es cuántos sitios se miran, y múltiplo de 32.
std::size_t cuenta(const char* texto, std::size_t n, const char* patron) {
    const __m256i primera = _mm256_set1_epi8(patron[0]);
    const __m256i ultima = _mm256_set1_epi8(patron[15]);
    std::size_t veces = 0;
    for (std::size_t i = 0; i < n; i += 32) {
        const __m256i a = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(texto + i));
        const __m256i b = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(texto + i + 15));
        const __m256i dos = _mm256_and_si256(_mm256_cmpeq_epi8(a, primera), _mm256_cmpeq_epi8(b, ultima));
        for (auto bits = static_cast<unsigned>(_mm256_movemask_epi8(dos)); bits != 0; bits &= bits - 1)
            veces += std::memcmp(texto + i + __builtin_ctz(bits), patron, 16) == 0;
    }
    return veces;
}
