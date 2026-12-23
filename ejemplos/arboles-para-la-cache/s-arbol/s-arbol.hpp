#pragma once
#include <bit>
#include <climits>
#include <cstdlib>
#include <immintrin.h>
#include <memory>
#include <span>

// Un árbol B sin punteros. Cada nodo son 16 claves, una línea de caché, y tiene 17 hijos.
class SArbol {
public:
    static constexpr std::size_t B = 16;

    explicit SArbol(std::span<const int> ordenadas)
        : nodos_((ordenadas.size() + B - 1) / B), t_(pedir(nodos_ * B)) {
        colocar(ordenadas, 0, 0);
    }

    // region: hijo
    static std::size_t hijo(std::size_t nodo, std::size_t i) { return nodo * (B + 1) + i + 1; }
    // endregion

    // region: menores
    // Compara x con las 16 claves de una vez. Sale un número de 16 bits con un 1 por cada clave menor.
    static std::size_t menores(const int* nodo, __m512i x) {
        const __mmask16 m = _mm512_cmplt_epi32_mask(_mm512_load_si512(nodo), x);
        return std::size_t(std::popcount(m));
    }
    // endregion

    // region: buscar
    // La primera clave que no es menor que x. Si no hay ninguna, el mayor entero.
    int buscar(int x) const {
        const __m512i dieciseis_veces = _mm512_set1_epi32(x);
        int mejor = INT_MAX;
        for (std::size_t nodo = 0; nodo < nodos_;) {
            const int* claves = &t_[nodo * B];
            const std::size_t i = menores(claves, dieciseis_veces);
            if (i < B) mejor = claves[i];
            nodo = hijo(nodo, i);
        }
        return mejor;
    }
    // endregion

private:
    struct Soltar {
        void operator()(int* p) const { std::free(p); }
    };
    using Casillas = std::unique_ptr<int[], Soltar>;

    static Casillas pedir(std::size_t casillas) {
        return Casillas(static_cast<int*>(std::aligned_alloc(64, casillas * sizeof(int))));
    }

    std::size_t colocar(std::span<const int> ordenadas, std::size_t desde, std::size_t nodo) {
        if (nodo >= nodos_) return desde;
        for (std::size_t i = 0; i < B; ++i) {
            desde = colocar(ordenadas, desde, hijo(nodo, i));
            t_[nodo * B + i] = desde < ordenadas.size() ? ordenadas[desde++] : INT_MAX;
        }
        return colocar(ordenadas, desde, hijo(nodo, B));
    }

    std::size_t nodos_;
    Casillas t_;
};
