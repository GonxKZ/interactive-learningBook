#pragma once

#include <algorithm>
#include <cstdint>
#include <numeric>
#include <string_view>
#include <utility>
#include <vector>

using Puestos = std::vector<std::uint32_t>;

// region: comparando
// Los finales del texto, ordenados comparándolos letra a letra.
inline Puestos comparando(std::string_view texto) {
    Puestos sa(texto.size());
    std::iota(sa.begin(), sa.end(), 0u);
    std::sort(sa.begin(), sa.end(),
              [&](auto a, auto b) { return texto.substr(a) < texto.substr(b); });
    return sa;
}
// endregion

// region: reparte
// Coloca los finales según su puesto. Los que empatan se quedan en el orden de `llegan`.
inline void reparte(const Puestos& llegan, const Puestos& puesto, std::uint32_t distintos, Puestos& sa) {
    Puestos primero(distintos + 1);
    for (const auto p : puesto) ++primero[p + 1];
    std::partial_sum(primero.begin(), primero.end(), primero.begin());
    for (const auto i : llegan) sa[primero[puesto[i]]++] = i;
}
// endregion

// region: doblando
// Ordena por las 2, 4, 8… primeras letras. Después de cada ronda llama a `mira`.
template <class Mira>
Puestos doblando(std::string_view texto, Mira mira) {
    const auto n = static_cast<std::uint32_t>(texto.size());
    Puestos sa(n), puesto(n), otro(n);
    if (n == 0) return sa;
    for (std::uint32_t i = 0; i < n; ++i) puesto[i] = static_cast<unsigned char>(texto[i]);
    std::iota(otro.begin(), otro.end(), 0u);
    reparte(otro, puesto, 256, sa);                          // por una letra
    for (std::uint32_t k = 1;; k *= 2) {
        // Por la segunda mitad. Los que se acaban antes van delante, y los demás ya están ordenados.
        std::uint32_t van = 0;
        for (std::uint32_t i = n - k; i < n; ++i) otro[van++] = i;
        for (const auto i : sa)
            if (i >= k) otro[van++] = i - k;
        // Y por la primera.
        reparte(otro, puesto, std::ranges::max(puesto) + 1, sa);

        // Puestos nuevos. Solo empatan los que tenían iguales los dos.
        const auto mitades = [&](std::uint32_t i) {
            return std::pair(puesto[i], i + k < n ? puesto[i + k] + 1 : 0);
        };
        otro[sa[0]] = 0;
        for (std::uint32_t p = 1; p < n; ++p)
            otro[sa[p]] = otro[sa[p - 1]] + (mitades(sa[p]) != mitades(sa[p - 1]));
        std::swap(puesto, otro);
        mira(2 * k, sa, puesto);
        if (puesto[sa[n - 1]] == n - 1) return sa;           // ya no empata nadie
    }
}
// endregion

inline Puestos doblando(std::string_view texto) {
    return doblando(texto, [](auto, const auto&, const auto&) {});
}

// region: busca
// Los finales que empiezan por el patrón, que están seguidos.
inline auto busca(std::string_view texto, const Puestos& sa, std::string_view patron) {
    return std::ranges::equal_range(sa, patron, {},
                                    [&](std::uint32_t i) { return texto.substr(i, patron.size()); });
}
// endregion

// region: kasai
// lcp[p]: cuántas letras comparten al empezar el final del puesto p y el de antes.
inline Puestos compartidas(std::string_view texto, const Puestos& sa) {
    const std::size_t n = texto.size();
    Puestos puesto(n), lcp(n);
    for (std::uint32_t p = 0; p < n; ++p) puesto[sa[p]] = p;
    std::size_t largo = 0;
    for (std::size_t i = 0; i < n; ++i) {
        if (puesto[i] == 0) {
            largo = 0;
            continue;
        }
        const std::size_t j = sa[puesto[i] - 1];
        while (i + largo < n && j + largo < n && texto[i + largo] == texto[j + largo]) ++largo;
        lcp[puesto[i]] = static_cast<std::uint32_t>(largo);
        if (largo > 0) --largo;
    }
    return lcp;
}
// endregion
