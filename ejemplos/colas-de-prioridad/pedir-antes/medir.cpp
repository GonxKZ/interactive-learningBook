#include <cstdio>
#include <cstdlib>
#include <memory>
#include <random>
#include <vector>

#include "medir.hpp"

using Numero = std::uint32_t;

struct Liberar {
    void operator()(void* p) const { std::free(p); }
};

// Qué se hace al llegar a la casilla i, antes de mirar a sus hijos.
struct Nada {
    static void pedir(const Numero*, std::size_t) {}
};

// region: pedir
// Los dieciséis descendientes que hay cuatro pisos más abajo están seguidos y llenan una línea.
struct CuatroPisosAntes {
    static void pedir(const Numero* t, std::size_t i) { __builtin_prefetch(t + 16 * i + 15); }
};
// endregion

// Un montículo de dos hijos que elige al menor de los hermanos sin saltar.
template <class Antes>
class Monticulo {
public:
    explicit Monticulo(std::size_t tope) {
        const std::size_t bytes = ((tope + 2) * sizeof(Numero) + 63) / 64 * 64;
        todo_.reset(static_cast<Numero*>(std::aligned_alloc(64, bytes)));
        t_ = todo_.get() + 1;
    }

    void meter(Numero x) {
        std::size_t i = n_++;
        for (; i > 0 && x < t_[(i - 1) / 2]; i = (i - 1) / 2) t_[i] = t_[(i - 1) / 2];
        t_[i] = x;
    }

    // region: sacar
    Numero sacar() {
        const Numero menor = t_[0], x = t_[--n_];
        std::size_t i = 0;
        while (2 * i + 2 < n_) {
            Antes::pedir(t_, i);
            const std::size_t hijo = 2 * i + 1 + std::size_t(t_[2 * i + 2] < t_[2 * i + 1]);
            if (!(t_[hijo] < x)) break;
            t_[i] = t_[hijo];
            i = hijo;
        }
        if (2 * i + 2 == n_ && t_[2 * i + 1] < x) {
            t_[i] = t_[2 * i + 1];
            i = 2 * i + 1;
        }
        t_[i] = x;
        return menor;
    }
    // endregion

private:
    std::unique_ptr<Numero, Liberar> todo_;
    Numero* t_ = nullptr;
    std::size_t n_ = 0;
};

template <class Cola>
double ciclos_por_numero(const std::vector<Numero>& numeros, std::size_t n) {
    std::uint64_t total = 0;
    for (std::size_t trozo = 0; trozo + n <= numeros.size(); trozo += n) {
        Cola cola(n);
        const std::uint64_t antes = ciclos();
        for (std::size_t i = 0; i < n; ++i) cola.meter(numeros[trozo + i]);
        Numero suma = 0, anterior = 0;
        for (std::size_t i = 0; i < n; ++i) {
            const Numero x = cola.sacar();
            if (x < anterior) std::abort();
            suma += anterior = x;
        }
        total += ciclos() - antes;
        usar(suma);
    }
    return double(total) / double(numeros.size());
}

int main() {
    fijar();
    constexpr std::size_t MIL = 1 << 10, MILLON = 1 << 20;
    std::mt19937 azar(1964);
    std::vector<Numero> todos(8 * MILLON);
    for (Numero& x : todos) x = Numero(azar());
    const std::vector<Numero> primeros(todos.begin(), todos.begin() + MILLON);
    for (int tanda = 0; tanda < 6; ++tanda)
        for (const std::size_t n : {MIL, 64 * MIL, MILLON, 8 * MILLON}) {
            const std::vector<Numero>& v = n > MILLON ? todos : primeros;
            std::printf("%zu sin-pedir %.1f\n", n, ciclos_por_numero<Monticulo<Nada>>(v, n));
            std::printf("%zu pidiendo-antes %.1f\n", n, ciclos_por_numero<Monticulo<CuatroPisosAntes>>(v, n));
            std::fflush(stdout);
        }
}
