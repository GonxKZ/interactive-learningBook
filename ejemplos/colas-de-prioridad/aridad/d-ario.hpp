#pragma once
#include <bit>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <immintrin.h>
#include <memory>

struct Liberar {
    void operator()(void* p) const { std::free(p); }
};

using Numero = std::uint32_t;

// Tres maneras de encontrar al menor de D hermanos que están seguidos a partir de t.

// region: con-saltos
struct ConSaltos {
    template <std::size_t D>
    static std::size_t menor(const Numero* t) {
        std::size_t m = 0;
        for (std::size_t h = 1; h < D; ++h)
            if (t[h] < t[m]) {
                asm volatile("");  // Para que GCC deje el salto.
                m = h;
            }
        return m;
    }
};
// endregion

// region: sin-saltos
struct SinSaltos {
    template <std::size_t D>
    static std::size_t menor(const Numero* t) {
        std::size_t m = 0;
        for (std::size_t h = 1; h < D; ++h) m += (h - m) * std::size_t(t[h] < t[m]);
        return m;
    }
};
// endregion

// region: de-golpe
// Los dieciséis hermanos llenan una línea de caché.
struct DeGolpe {
    template <std::size_t D>
    static std::size_t menor(const Numero* t) {
        static_assert(D == 16);
        const __m512i linea = _mm512_load_si512(t);
        const __m512i menor = _mm512_set1_epi32(int(_mm512_reduce_min_epu32(linea)));
        return std::size_t(std::countr_zero(unsigned(_mm512_cmpeq_epi32_mask(linea, menor))));
    }
};
// endregion

// Un montículo en el que cada nodo tiene D hijos.
template <std::size_t D, class Elige>
class DArio {
public:
    explicit DArio(std::size_t tope) {
        // region: colocar
        // Se dejan D - 1 casillas sin usar delante de la raíz. Así cada grupo de hermanos empieza
        // en un múltiplo de D, y dieciséis hermanos no se reparten nunca entre dos líneas.
        const std::size_t bytes = ((tope + D) * sizeof(Numero) + 63) / 64 * 64;
        todo_.reset(static_cast<Numero*>(std::aligned_alloc(64, bytes)));
        t_ = todo_.get() + (D - 1);
        // endregion
    }

    void meter(Numero x) { subir(n_++, x); }

    // region: sacar
    Numero sacar() {
        const Numero menor = t_[0], x = t_[--n_];
        std::size_t i = 0;
        while (D * i + D < n_) {
            const std::size_t hijo = D * i + 1 + Elige::template menor<D>(t_ + D * i + 1);
            if (!(t_[hijo] < x)) break;
            t_[i] = t_[hijo];
            i = hijo;
        }
        // Puede quedar un padre al que le falten hijos. Solo pasa en el último piso.
        if (D * i + 1 < n_ && D * i + D >= n_) {
            std::size_t hijo = D * i + 1;
            for (std::size_t h = hijo + 1; h < n_; ++h)
                if (t_[h] < t_[hijo]) hijo = h;
            if (t_[hijo] < x) {
                t_[i] = t_[hijo];
                i = hijo;
            }
        }
        t_[i] = x;
        return menor;
    }
    // endregion

private:
    std::unique_ptr<Numero, Liberar> todo_;
    Numero* t_ = nullptr;
    std::size_t n_ = 0;

    void subir(std::size_t i, Numero x) {
        while (i > 0 && x < t_[(i - 1) / D]) {
            t_[i] = t_[(i - 1) / D];
            i = (i - 1) / D;
        }
        t_[i] = x;
    }
};
