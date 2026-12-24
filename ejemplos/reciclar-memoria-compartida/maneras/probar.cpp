#include <cstdio>
#include <latch>
#include <print>
#include <thread>
#include <vector>
#include "contar.h"
#include "epocas.h"
#include "peligro.h"
#include "reposo.h"

// region: probar
// Siete cajas cobran sin parar mientras el dueño cambia los precios.
template <class Manera>
void prueba(const char* nombre, int cambios) {
    const long antes = vivas;
    std::atomic<long> mal = 0;
    {
        Manera m;
        std::atomic<bool> cerrado = false;
        std::latch abiertas(max_hilos - 1);
        std::vector<std::jthread> cajas;
        for (int h = 1; h < max_hilos; ++h)
            cajas.emplace_back([&, h] {
                long suyos = 0, suyos_mal = 0;
                if constexpr (requires { m.llega(h); }) m.llega(h);
                while (!cerrado) {
                    for (int k = 0; k < 10; ++k)
                        suyos_mal += m.lee(h, [](const Tarifas& t) {
                            return t.cafe + t.tostada != t.desayuno;
                        });
                    if constexpr (requires { m.descansa(h); })
                        m.descansa(h);
                    if (suyos == 0) abiertas.count_down();
                    suyos += 10;
                }
                if constexpr (requires { m.se_va(h); }) m.se_va(h);
                mal += suyos_mal;
            });
        abiertas.wait();
        for (int k = 1; k <= cambios; ++k) m.publica(new Tarifas(k));
        cerrado = true;
    }
    std::println("{:<24}{:>6}{:>14}", nombre, mal.load(),
                 vivas - antes);
    std::fflush(stdout);
}
// endregion

int main() {
    std::println("{:<24}{:>6}{:>14}", "", "mal", "sin liberar");
    prueba<ConCerrojo>("cerrojo de lectores", 100);
    prueba<Contando>("contar referencias", 20'000);
    prueba<ConPeligro<Propia>>("punteros de peligro", 20'000);
    prueba<ConPeligro<Ajena>>("  con barrera ajena", 20'000);
    prueba<ConEpocas<Propia>>("épocas", 20'000);
    prueba<ConEpocas<Ajena>>("  con barrera ajena", 20'000);
    prueba<ConReposo>("reposo", 20'000);
}
