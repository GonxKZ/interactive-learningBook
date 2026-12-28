#pragma once

#include <bit>
#include <cstddef>
#include <cstdint>
#include <string>
#include <string_view>
#include <vector>

#include "sufijos.hpp"

constexpr std::string_view LETRAS = "ACGT";
inline unsigned numero(char letra) {
    return letra == 'A' ? 0 : letra == 'C' ? 1 : letra == 'G' ? 2 : 3;
}

// region: bloque
// Una línea de caché: 192 letras, y cuántas de cada una hay antes. De cada letra, sus dos bits
// van separados. Los altos de 64 letras están en una palabra y los bajos, en otra.
struct alignas(64) Bloque {
    std::uint32_t antes[4];
    std::uint64_t altos[3], bajos[3];
};
// endregion

// region: primeras
// Unos en los `cuantos` bits de abajo, de 0 a 64. Con 64 los pone la segunda mitad.
inline std::uint64_t primeras(std::uint64_t cuantos) {
    return ((std::uint64_t{1} << (cuantos & 63)) - 1) | (0 - (cuantos >> 6));
}
// endregion

// region: rango
// Cuántas veces sale `letra` en las i primeras casillas.
inline std::uint32_t rango(const Bloque* bloques, unsigned letra, std::size_t i) {
    const Bloque& b = bloques[i / 192];
    const auto faltan = static_cast<int>(i % 192);
    // Todo unos si ese bit de la letra es un cero, y todo ceros si es un uno.
    const std::uint64_t alto = std::uint64_t{letra >> 1} - 1, bajo = std::uint64_t{letra & 1} - 1;
    std::uint32_t van = b.antes[letra];
    for (int w = 0; w < 3; ++w) {
        const std::uint64_t iguales = (b.altos[w] ^ alto) & (b.bajos[w] ^ bajo);
        // De estas 64, solo cuentan las que van antes de la i.
        const auto cuentan = static_cast<std::uint64_t>(std::clamp(faltan - 64 * w, 0, 64));
        van += static_cast<std::uint32_t>(std::popcount(iguales & primeras(cuentan)));
    }
    return van;
}
// endregion

constexpr std::uint32_t CADA = 32; // se guarda dónde empieza una fila de cada 32

struct Indice {
    std::vector<Bloque> ultima;         // la columna L
    std::size_t filas, del_dolar = 0;         // la fila en la que L tiene el $
    std::uint32_t menores[4] = {};      // cuántas filas empiezan por algo menor que cada letra
    std::vector<std::uint64_t> marcas;  // un bit por fila, a uno si se guarda dónde empieza
    std::vector<std::uint32_t> guardadas_antes, guardadas;

    Indice(std::string_view texto, const Puestos& sa) : filas(texto.size() + 1) {
        // El $ va el primero y no está en `sa`. La fila 0 es la suya.
        ultima.resize(filas / 192 + 1);
        marcas.resize(filas / 64 + 1);
        std::uint32_t van[4] = {};
        for (std::size_t fila = 0; fila <= filas; ++fila) {
            if (fila % 192 == 0) std::copy(van, van + 4, ultima[fila / 192].antes);
            if (fila == filas) break;
            if (fila % 64 == 0)
                guardadas_antes.push_back(static_cast<std::uint32_t>(guardadas.size()));
            const std::size_t empieza = fila == 0 ? texto.size() : sa[fila - 1];
            if (empieza % CADA == 0) {
                marcas[fila / 64] |= std::uint64_t{1} << fila % 64;
                guardadas.push_back(static_cast<std::uint32_t>(empieza));
            }
            if (empieza == 0) {
                del_dolar = fila; // se guarda como una A, y al contar se descuenta
                continue;
            }
            const unsigned letra = numero(texto[empieza - 1]);
            Bloque& b = ultima[fila / 192];
            const std::size_t w = fila % 192 / 64, bit = fila % 192 % 64;
            b.altos[w] |= std::uint64_t{letra >> 1} << bit;
            b.bajos[w] |= std::uint64_t{letra & 1} << bit;
            ++van[letra];
        }
        menores[0] = 1;
        for (int c = 1; c < 4; ++c) menores[c] = menores[c - 1] + van[c - 1];
    }

    // region: salta
    // Delante de la fila i hay unas cuantas que acaban en `letra`. En F, esas mismas letras llegan
    // hasta esta fila.
    std::size_t salta(unsigned letra, std::size_t i) const {
        const bool sobra = i / 192 == del_dolar / 192 && i > del_dolar && letra == 0;
        return menores[letra] + rango(ultima.data(), letra, i) - sobra;
    }
    // endregion

    // region: cuenta
    std::pair<std::size_t, std::size_t> busca(std::string_view patron) const {
        std::size_t desde = 0, hasta = filas;
        for (std::size_t k = patron.size(); k-- > 0 && desde < hasta;) {
            const unsigned letra = numero(patron[k]);
            desde = salta(letra, desde);
            hasta = salta(letra, hasta);
        }
        return {desde, hasta};
    }
    // endregion

    // region: empieza
    // En qué letra del texto empieza la fila. Si no está guardado, se retrocede hasta una que sí.
    std::size_t empieza(std::size_t fila) const {
        for (std::size_t pasos = 0;; ++pasos) {
            const std::uint64_t palabra = marcas[fila / 64], bit = std::uint64_t{1} << fila % 64;
            if (palabra & bit) {
                const int delante = std::popcount(palabra & (bit - 1));
                return guardadas[guardadas_antes[fila / 64] + static_cast<unsigned>(delante)] + pasos;
            }
            fila = salta(letra_en(fila), fila);
        }
    }
    // endregion

    unsigned letra_en(std::size_t fila) const {
        const Bloque& b = ultima[fila / 192];
        const std::size_t w = fila % 192 / 64, bit = fila % 192 % 64;
        return static_cast<unsigned>((b.altos[w] >> bit & 1) << 1 | (b.bajos[w] >> bit & 1));
    }

    std::size_t bytes_para_contar() const { return ultima.size() * sizeof(Bloque); }
    std::size_t bytes_para_situar() const {
        return marcas.size() * 8 + (guardadas_antes.size() + guardadas.size()) * 4;
    }
};
