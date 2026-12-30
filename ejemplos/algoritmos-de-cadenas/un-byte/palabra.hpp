#pragma once

#include <bit>
#include <cstdint>
#include <cstring>
#include <string_view>

// region: marca
constexpr std::uint64_t UNOS = 0x0101010101010101, ALTOS = 0x8080808080808080;

// Un 0x80 en cada byte de `x` que valga cero, y puede que en alguno de más arriba.
constexpr std::uint64_t ceros(std::uint64_t x) { return (x - UNOS) & ~x & ALTOS; }

// Lo mismo con cualquier byte: al hacer XOR con él, los que valían eso quedan a cero.
constexpr std::uint64_t los_que_valen(std::uint64_t x, std::uint8_t byte) { return ceros(x ^ (UNOS * byte)); }
// endregion

// region: de-ocho
inline std::size_t de_ocho_en_ocho(std::string_view texto, char letra) {
    std::size_t i = 0;
    for (; i + 8 <= texto.size(); i += 8) {
        std::uint64_t palabra;
        std::memcpy(&palabra, texto.data() + i, 8);
        if (const std::uint64_t hay = los_que_valen(palabra, static_cast<std::uint8_t>(letra)))
            return i + static_cast<std::size_t>(std::countr_zero(hay)) / 8;
    }
    for (; i < texto.size(); ++i)
        if (texto[i] == letra) return i;
    return std::string_view::npos;
}
// endregion
