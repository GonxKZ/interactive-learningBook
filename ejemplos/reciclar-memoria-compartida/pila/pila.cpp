#include <print>
#include <thread>
#include "pila.h"

#ifndef CUIDADO
#define CUIDADO true
#endif

int main() {
    constexpr long cada_uno = 300'000;
    Pila<CUIDADO> pila;
    std::atomic<long> metido = 0, sacado = 0;
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < hilos; ++h)
            equipo.emplace_back([&, h] {
                long mete = 0, saca = 0;
                for (long k = 1; k <= cada_uno; ++k) {
                    pila.mete(k);
                    mete += k;
                    if (auto v = pila.saca(h)) saca += *v;
                }
                metido += mete;
                sacado += saca;
                anuncios[h].mira = nullptr;
                while (!retirados.empty()) {
                    revisa();
                    std::this_thread::yield();
                }
            });
    }
    while (auto v = pila.saca(0)) sacado += *v;
    revisa();
    std::println("metido {}", metido.load());
    std::println("sacado {}", sacado.load());
    std::println("sin liberar {}", retirados.size());
}
