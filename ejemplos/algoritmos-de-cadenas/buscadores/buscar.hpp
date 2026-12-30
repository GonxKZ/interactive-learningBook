#pragma once

#include <immintrin.h>

#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <string_view>
#include <vector>

// Todas dicen dónde empieza la primera aparición, o `nada` si no hay ninguna.
inline constexpr std::size_t nada = std::string_view::npos;

// region: ingenua
std::size_t ingenua(const auto& texto, std::string_view patron) {
    for (std::size_t i = 0; i + patron.size() <= texto.size(); ++i) {
        std::size_t j = 0;
        while (j < patron.size() && texto[i + j] == patron[j]) ++j;
        if (j == patron.size()) return i;
    }
    return nada;
}
// endregion

// region: fallo
// fallo[j]: cuántas letras siguen valiendo cuando ya casaban j y la siguiente no casa.
inline std::vector<int> funcion_de_fallo(std::string_view patron) {
    std::vector<int> fallo(patron.size() + 1);
    int j = fallo[0] = -1;                          // con ninguna, a la letra siguiente
    for (std::size_t i = 0; i < patron.size(); ++i) {
        while (j >= 0 && patron[i] != patron[j]) j = fallo[j];
        fallo[i + 1] = ++j;
    }
    return fallo;
}
// endregion

// region: kmp
std::size_t kmp(const auto& texto, std::string_view patron) {
    const std::vector<int> fallo = funcion_de_fallo(patron);
    int j = 0;                                      // cuántas letras del patrón casan ya
    for (std::size_t i = 0; i < texto.size(); ++i) {
        while (j >= 0 && texto[i] != patron[j]) j = fallo[j];
        if (++j == std::ssize(patron)) return i + 1 - patron.size();
    }
    return nada;
}
// endregion

// region: kmp-con-bucle
std::size_t kmp_con_bucle(const auto& texto, std::string_view patron) {
    const std::vector<int> fallo = funcion_de_fallo(patron);
    for (std::size_t i = 0;;) {
        while (i < texto.size() && texto[i] != patron[0]) ++i;      // no casa ninguna
        if (i++ == texto.size()) return nada;
        for (int j = 1; j > 0;) {
            if (j == std::ssize(patron)) return i - patron.size();
            if (i == texto.size()) return nada;
            if (texto[i] == patron[j]) ++i, ++j;
            else j = fallo[j];
        }
    }
}
// endregion

// region: horspool
std::size_t horspool(const auto& texto, std::string_view patron) {
    const std::size_t m = patron.size();
    std::array<std::size_t, 256> salto;
    salto.fill(m);                                  // las letras que no salen en el patrón
    for (std::size_t j = 0; j + 1 < m; ++j)
        salto[static_cast<unsigned char>(patron[j])] = m - 1 - j;

    for (std::size_t i = 0; i + m <= texto.size();) {
        std::size_t j = m;
        while (j > 0 && texto[i + j - 1] == patron[j - 1]) --j;
        if (j == 0) return i;
        i += salto[static_cast<unsigned char>(texto[i + m - 1])];
    }
    return nada;
}
// endregion

// region: rabin-karp
inline constexpr std::uint64_t PRIMO = (1ULL << 61) - 1;

// El resto de dividir entre 2⁶¹ − 1 sale con una suma: 2⁶¹ y 1 dan el mismo.
constexpr std::uint64_t resto(std::uint64_t x) {
    x = (x & PRIMO) + (x >> 61);
    return x < PRIMO ? x : x - PRIMO;
}
constexpr std::uint64_t por(std::uint64_t a, std::uint64_t b) {
    const auto x = static_cast<unsigned __int128>(a) * b;
    return resto((static_cast<std::uint64_t>(x) & PRIMO) + static_cast<std::uint64_t>(x >> 61));
}

std::size_t rabin_karp(const auto& texto, std::string_view patron, std::uint64_t base) {
    const std::size_t m = patron.size();
    if (texto.size() < m) return nada;
    std::uint64_t buscado = 0, ventana = 0, peso = 1;       // peso: base elevado a m − 1
    for (std::size_t j = 0; j < m; ++j) {
        buscado = resto(por(buscado, base) + static_cast<unsigned char>(patron[j]));
        ventana = resto(por(ventana, base) + static_cast<unsigned char>(texto[j]));
        if (j > 0) peso = por(peso, base);
    }
    for (std::size_t i = 0;; ++i) {
        if (ventana == buscado) {                           // casi seguro; se comprueba
            std::size_t j = 0;
            while (j < m && texto[i + j] == patron[j]) ++j;
            if (j == m) return i;
        }
        if (i + m == texto.size()) return nada;
        const auto sale = static_cast<unsigned char>(texto[i]);
        const auto entra = static_cast<unsigned char>(texto[i + m]);
        // Fuera la primera, todo un puesto a la izquierda, y la nueva al final.
        ventana = resto(por(ventana + PRIMO - por(sale, peso), base) + entra);
    }
}
// endregion

// region: filtro
// De 32 en 32 posiciones: ¿está ahí la primera letra, y la última donde le toca?
inline std::size_t filtro(std::string_view texto, std::string_view patron) {
    const std::size_t m = patron.size();
    const __m256i primera = _mm256_set1_epi8(patron.front());
    const __m256i ultima = _mm256_set1_epi8(patron.back());
    std::size_t i = 0;
    for (; i + m - 1 + 32 <= texto.size(); i += 32) {
        const char* aqui = texto.data() + i;
        const __m256i a = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(aqui));
        const __m256i b = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(aqui + m - 1));
        const __m256i dos = _mm256_and_si256(_mm256_cmpeq_epi8(a, primera), _mm256_cmpeq_epi8(b, ultima));
        for (auto bits = static_cast<unsigned>(_mm256_movemask_epi8(dos)); bits != 0; bits &= bits - 1) {
            const std::size_t donde = i + static_cast<std::size_t>(__builtin_ctz(bits));
            if (std::memcmp(texto.data() + donde, patron.data(), m) == 0) return donde;
        }
    }
    const std::size_t resto = ingenua(texto.substr(i), patron);     // las que no llenan 32
    return resto == nada ? nada : i + resto;
}
// endregion

// region: mixta
// El filtro, hasta que uno de cada dos sitios da un candidato falso. Entonces, KMP.
inline std::size_t mixta(std::string_view texto, std::string_view patron) {
    const std::size_t m = patron.size();
    const __m256i primera = _mm256_set1_epi8(patron.front());
    const __m256i ultima = _mm256_set1_epi8(patron.back());
    std::size_t i = 0, falsos = 0;
    for (; i + m - 1 + 32 <= texto.size() && falsos <= 100 + i / 2; i += 32) {
        const char* aqui = texto.data() + i;
        const __m256i a = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(aqui));
        const __m256i b = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(aqui + m - 1));
        const __m256i dos = _mm256_and_si256(_mm256_cmpeq_epi8(a, primera), _mm256_cmpeq_epi8(b, ultima));
        for (auto bits = static_cast<unsigned>(_mm256_movemask_epi8(dos)); bits != 0; bits &= bits - 1) {
            const std::size_t donde = i + static_cast<std::size_t>(__builtin_ctz(bits));
            if (std::memcmp(texto.data() + donde, patron.data(), m) == 0) return donde;
            ++falsos;
        }
    }
    const std::size_t resto = kmp(texto.substr(i), patron);
    return resto == nada ? nada : i + resto;
}
// endregion
