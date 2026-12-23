#include <cstdio>
#include "anillo.hpp"

struct Orden {
    long precio, cantidad;
};

// region: pegadas
struct Pegadas {
    std::atomic<long> publicado, leido;
};
// endregion

int main()
{
    Anillo<Orden, 8> anillo;
    std::printf("sitios de un anillo de 8\n  ");
    for (const long n : {0, 1, 7, 8, 9, 100, 1'000'000'007})
        std::printf(" la %ld va al %td.", n, &anillo[n] - anillo.entradas.data());

    struct {
        Secuencia productor, consumidor;
    } nuestras;
    Pegadas pegadas;
    const auto lejos = [](auto& a, auto& b) {
        return reinterpret_cast<char*>(&b) - reinterpret_cast<char*>(&a);
    };
    std::printf("\n\nde una secuencia a la otra hay %td bytes, y sin alignas habría %td\n",
                lejos(nuestras.productor, nuestras.consumidor),
                lejos(pegadas.publicado, pegadas.leido));
}
