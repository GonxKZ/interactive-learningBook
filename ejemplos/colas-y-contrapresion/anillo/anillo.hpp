#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <bit>
#include <cstddef>
#include <thread>

// region: anillo
/// Hasta qué número ha llegado alguien. Solo la escribe su dueño.
struct alignas(64) Secuencia {
    std::atomic<long> valor{-1};
};

template <class Entrada, std::size_t tamano>
struct Anillo {
    static_assert(std::has_single_bit(tamano), "el tamaño es una potencia de dos");

    std::array<Entrada, tamano> entradas{};
    Secuencia cursor;  // la última publicada

    Entrada& operator[](long numero) { return entradas[numero & (tamano - 1)]; }
};
// endregion

inline long la_menor(auto&... secuencias)
{
    return std::min({secuencias.valor.load(std::memory_order_acquire)...});
}

// region: produce
/// Rellena las entradas de 0 a cuantas - 1. No pisa ninguna que le falte por
/// leer a alguno de los que van detrás.
template <class Entrada, std::size_t tamano>
void produce(Anillo<Entrada, tamano>& anillo, long cuantas, auto rellena, auto&... detras)
{
    long leidas = -1;
    for (long n = 0; n < cuantas; ++n) {
        while (leidas < n - long{tamano}) {
            leidas = la_menor(detras...);
            if (leidas < n - long{tamano}) std::this_thread::yield();
        }
        rellena(anillo[n], n);
        anillo.cursor.valor.store(n, std::memory_order_release);
    }
}
// endregion

// region: consume
/// Trata cada entrada cuando la han soltado todos los que van delante.
template <class Entrada, std::size_t tamano>
void consume(Anillo<Entrada, tamano>& anillo, long cuantas, Secuencia& mia, auto trata,
             auto&... delante)
{
    for (long n = 0; n < cuantas;) {
        const long hasta = la_menor(delante...);
        if (hasta < n) {
            std::this_thread::yield();
            continue;
        }
        for (; n <= hasta; ++n) trata(anillo[n], n);
        mia.valor.store(hasta, std::memory_order_release);
    }
}
// endregion
