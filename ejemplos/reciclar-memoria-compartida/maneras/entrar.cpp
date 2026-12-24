#include <chrono>
#include <latch>
#include <print>
#include <thread>
#include <vector>
#include "contar.h"

// region: entrar
// Las veces que el dueño consigue cambiar los precios en un segundo
// mientras unas cuantas cajas cobran sin parar.
long entra(int cajas) {
    ConCerrojo precios;
    std::atomic<bool> cerrado = false;
    std::latch abiertas(cajas + 1);
    std::vector<std::jthread> cobran;
    for (int h = 1; h <= cajas; ++h)
        cobran.emplace_back([&, h] {
            abiertas.arrive_and_wait();
            while (!cerrado)
                precios.lee(h, [](const Tarifas& t) { return t.cafe; });
        });
    abiertas.arrive_and_wait();
    using Reloj = std::chrono::steady_clock;
    const auto fin = Reloj::now() + std::chrono::seconds(1);
    long veces = 0;
    while (Reloj::now() < fin)
        precios.publica(new Tarifas(++veces));
    cerrado = true;
    return veces;
}
// endregion

int main() {
    std::println("sin nadie cobrando {:>9}", entra(0));
    for (int vez = 0; vez < 3; ++vez)
        std::println("con siete cajas    {:>9}", entra(7));
}
