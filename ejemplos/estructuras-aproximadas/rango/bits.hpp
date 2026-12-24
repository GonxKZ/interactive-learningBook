#pragma once

#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <immintrin.h>
#include <vector>

// region: vector
// Un vector de bits que no cambia. Cada 4096 bits se apunta cuántos unos
// van desde el principio, y cada 512, cuántos desde el apunte grande.
struct Bits {
    std::vector<std::uint64_t> palabras, grandes;
    std::vector<std::uint16_t> pequenos;
    std::vector<std::uint32_t> pistas;
    std::size_t unos = 0;

    explicit Bits(std::vector<std::uint64_t> p) : palabras(std::move(p)) {
        palabras.resize((palabras.size() / 64 + 1) * 64);
        for (std::size_t i = 0; i < palabras.size(); ++i) {
            if (i % 64 == 0) grandes.push_back(unos);
            if (i % 8 == 0)
                pequenos.push_back(
                    static_cast<std::uint16_t>(unos - grandes.back()));
            const std::size_t hay = std::popcount(palabras[i]);
            // Uno de cada 4096 unos deja dicho en qué bloque grande está.
            if (pistas.size() * 4096 < unos + hay)
                pistas.push_back(static_cast<std::uint32_t>(i / 64));
            unos += hay;
        }
        pistas.push_back(static_cast<std::uint32_t>(grandes.size() - 1));
    }
    // endregion

    // region: rango
    // Cuántos unos hay delante de la posición i.
    std::size_t rango(std::size_t i) const {
        std::size_t van = grandes[i / 4096] + pequenos[i / 512];
        for (std::size_t p = i / 512 * 8; p < i / 64; ++p)
            van += std::popcount(palabras[p]);
        const std::uint64_t antes = (std::uint64_t{1} << i % 64) - 1;
        return van + std::popcount(palabras[i / 64] & antes);
    }
    // endregion

    // region: seleccion
    // Dónde está el uno que tiene k unos delante, con k menor que `unos`.
    std::size_t seleccion(std::size_t k) const {
        // El bloque grande, entre dos pistas.
        const auto desde = grandes.begin() + pistas[k / 4096];
        const auto hasta = grandes.begin() + pistas[k / 4096 + 1] + 1;
        const auto g = std::upper_bound(desde, hasta, k) - 1;
        k -= *g;
        // El pequeño, entre ocho.
        std::size_t q = static_cast<std::size_t>(g - grandes.begin()) * 8;
        const std::size_t ultimo = q + 7;
        while (q < ultimo && pequenos[q + 1] <= k) ++q;
        k -= pequenos[q];
        // La palabra, y dentro de ella el uno.
        std::size_t p = q * 8;
        for (;; ++p) {
            const std::size_t hay = std::popcount(palabras[p]);
            if (k < hay) break;
            k -= hay;
        }
        const auto solo = _pdep_u64(std::uint64_t{1} << k, palabras[p]);
        return p * 64 + std::countr_zero(solo);
    }
    // endregion

    double de_mas() const {
        const auto bytes = static_cast<double>(
            grandes.size() * 8 + pequenos.size() * 2 + pistas.size() * 4);
        return bytes / static_cast<double>(palabras.size() * 8);
    }
};
