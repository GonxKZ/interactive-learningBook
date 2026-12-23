#include <cstdio>
#include "anillo.hpp"

// region: orden
struct Orden {
    alignas(64) long numero;             // los dos primeros, quien produce
    long importe;
    alignas(64) long apuntada_en = -1;   // lo escribe el diario
    alignas(64) long copiada_en = -1;    // lo escribe la copia
};
// endregion

int main()
{
    constexpr long cuantas = 200'000;
    static Anillo<Orden, 1024> anillo;
    Secuencia diario, copia, cuentas;
    long antes_de_tiempo = 0, total = 0;

    // region: rombo
    std::jthread a{[&] {
        consume(anillo, cuantas, diario,
                [](Orden& o, long n) { o.apuntada_en = n; }, anillo.cursor);
    }};
    std::jthread b{[&] {
        consume(anillo, cuantas, copia,
                [](Orden& o, long n) { o.copiada_en = n; }, anillo.cursor);
    }};
    std::jthread c{[&] {
        consume(anillo, cuantas, cuentas,
                [&](Orden& o, long n) {
                    antes_de_tiempo += o.apuntada_en != n || o.copiada_en != n;
                    total += o.importe;
                },
                diario, copia);
    }};
    produce(anillo, cuantas,
            [](Orden& o, long n) { o.numero = n; o.importe = n % 100; }, cuentas);
    // endregion
    a.join(), b.join(), c.join();

    std::printf("%ld órdenes, con un total de %ld\n", cuantas, total);
    std::printf("aplicadas antes de estar en el diario y en la copia: %ld\n", antes_de_tiempo);
    std::printf("memoria del anillo: %zu bytes para %zu órdenes\n", sizeof anillo.entradas,
                anillo.entradas.size());
}
