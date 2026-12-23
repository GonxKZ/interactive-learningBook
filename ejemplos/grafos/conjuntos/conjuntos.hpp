#pragma once
#include <cstdint>
#include <numeric>
#include <utility>
#include <vector>

/** Qué cuidados se tienen, y cuántos enlaces se han seguido. */
struct Conjuntos {
    bool por_rango, aplanando;
    std::vector<std::uint32_t> padre;
    std::vector<std::uint8_t> rango;
    std::uint64_t enlaces = 0;

    Conjuntos(std::size_t n, bool con_rango, bool aplana)
        : por_rango(con_rango), aplanando(aplana), padre(n), rango(n) {
        std::iota(padre.begin(), padre.end(), 0u);
    }

    // region: buscar
    std::uint32_t buscar(std::uint32_t x) {
        std::uint32_t raiz = x;
        while (padre[raiz] != raiz) raiz = padre[raiz], ++enlaces;
        while (aplanando && padre[x] != raiz) x = std::exchange(padre[x], raiz);
        return raiz;
    }
    // endregion

    // region: unir
    bool unir(std::uint32_t a, std::uint32_t b) {
        a = buscar(a), b = buscar(b);
        if (a == b) return false;
        if (por_rango && rango[a] > rango[b]) std::swap(a, b);
        padre[a] = b;
        if (rango[a] == rango[b]) ++rango[b];
        return true;
    }
    // endregion

    /** El que más enlaces tiene hasta su raíz. */
    std::uint32_t altura() const {
        std::vector<std::uint32_t> pisos(padre.size()), camino;
        std::vector<bool> sabido(padre.size());
        std::uint32_t mas = 0;
        for (std::uint32_t v = 0; v < padre.size(); ++v) {
            std::uint32_t u = v;
            for (; !sabido[u] && padre[u] != u; u = padre[u]) camino.push_back(u);
            sabido[u] = true;
            for (; !camino.empty(); camino.pop_back()) {
                pisos[camino.back()] = pisos[u] + 1;
                u = camino.back();
                sabido[u] = true;
            }
            mas = std::max(mas, pisos[v]);
        }
        return mas;
    }
};
