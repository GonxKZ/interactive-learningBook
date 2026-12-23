#include <cstdio>
#include "anillo.hpp"

// region: tandas
/// Como `produce`, pero avisa una vez por cada `tanda` entradas.
template <class Entrada, std::size_t tamano>
long produce_a_tandas(Anillo<Entrada, tamano>& anillo, long cuantas, long tanda, auto rellena,
                      auto&... detras)
{
    long avisos = 0;
    for (long primera = 0; primera < cuantas; primera += tanda) {
        const long ultima = std::min(primera + tanda, cuantas) - 1;
        while (la_menor(detras...) < ultima - long{tamano}) std::this_thread::yield();
        for (long n = primera; n <= ultima; ++n) rellena(anillo[n], n);
        anillo.cursor.valor.store(ultima, std::memory_order_release);
        ++avisos;
    }
    return avisos;
}
// endregion

int main()
{
    constexpr long cuantas = 200'000;
    for (const long tanda : {1, 10, 1000}) {
        static Anillo<long, 1024> anillo;
        anillo.cursor.valor = -1;
        Secuencia lector;
        long suma = 0, avisos = 0;
        {
            std::jthread otro{[&] {
                consume(anillo, cuantas, lector, [&](long& valor, long) { suma += valor; },
                        anillo.cursor);
            }};
            avisos = produce_a_tandas(
                anillo, cuantas, tanda, [](long& valor, long n) { valor = n; }, lector);
        }
        std::printf("de %4ld en %4ld: %6ld avisos, y %s\n", tanda, tanda, avisos,
                    suma == cuantas * (cuantas - 1) / 2 ? "llegan todas" : "falta alguna");
    }
}
