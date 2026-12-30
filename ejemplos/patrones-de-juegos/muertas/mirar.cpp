#include <memory>
#include <print>
#include <random>

#include "reserva.hpp"

int main() {
    std::println("sin lista {}, con un número {}, con un puntero {} bytes",
                 sizeof(int) + sizeof(Viva), sizeof(Chispa), sizeof(ConPuntero));
    // region: orden
    Reserva<5> r;
    Chispa* c[5];
    for (Chispa*& una : c) una = r.enciende({}, 60);
    r.apaga(*c[1]);
    r.apaga(*c[3]);
    r.apaga(*c[0]);
    for (int i = 0; i < 3; ++i)
        std::print("la {} ", r.enciende({}, 60) - c[0]);
    // endregion
    std::println("y ya no quedan: {}", r.enciende({}, 60) == nullptr);

    // region: dos-veces
    Reserva<5> otra;
    Chispa* mala = otra.enciende({1, 1, 0, 0, 0xFF0000}, 60);
    otra.apaga(*mala);
    otra.apaga(*mala);  // la apagan dos sistemas distintos
    Chispa* roja = otra.enciende({1, 1, 0, 0, 0xFF0000}, 60);
    Chispa* azul = otra.enciende({9, 9, 0, 0, 0x0000FF}, 60);
    // endregion
    std::println("roja y azul son la misma: {}, y está en x = {}", roja == azul,
                 roja->viva.x);

    // region: buscar
    auto b = std::make_unique<Buscando<10'000>>();
    for (const int llenas : {0, 5'000, 9'000, 9'999}) {
        for (int i = 0; i < 10'000; ++i) b->chispas[i].queda = i < llenas;
        b->miradas = 0;
        b->enciende({}, 60);
        std::println("con {:>5} encendidas delante mira {:>6}", llenas,
                     b->miradas);
    }
    // endregion

    // region: batalla
    // Nacen 150 en cada fotograma y duran entre 30 y 90, así que las
    // apagadas quedan repartidas.
    std::mt19937 azar{9};
    for (Chispa& una : b->chispas) una.queda = 0;
    long encendidas = 0, miradas = 0;
    for (int f = 0; f < 600; ++f) {
        for (Chispa& una : b->chispas)
            if (una.queda > 0) --una.queda;
        b->miradas = 0;
        for (int i = 0; i < 150; ++i) b->enciende({}, 30 + int(azar() % 61));
        if (f < 100) continue;  // hasta que nacen tantas como se apagan
        miradas += b->miradas;
        for (const Chispa& una : b->chispas) encendidas += una.queda > 0;
    }
    // endregion
    std::println("en una batalla, con {} encendidas mira {} de media",
                 encendidas / 500, miradas / 500 / 150);
}
