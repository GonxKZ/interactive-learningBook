// Lo que cuesta entrar y salir cuando no hay nadie más, y una prueba.
#include "algoritmos.h"
#include <chrono>
#include <memory>
#include <print>
#include <thread>
#include <vector>
using reloj = std::chrono::steady_clock;
using nanosegundos = std::chrono::duration<double, std::nano>;

// Un hilo solo entra y sale. Nanosegundos por vez en la mejor tanda.
template <class Algoritmo>
double solo(Algoritmo& uno) {
    double mejor = 1e9;
    for (int tanda = 0; tanda < 500; tanda++) {
        auto antes = reloj::now();
        for (int i = 0; i < 1000; i++) {
            uno.entra(0);
            uno.sale(0);
        }
        nanosegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / 1000);
    }
    return mejor;
}

// Varios hilos suman en dos pasos con el algoritmo alrededor.
template <class Algoritmo>
int pierde(Algoritmo& uno, int hilos) {
    constexpr int cada_uno = 100'000;
    int contador = 0;
    {
        std::vector<std::jthread> grupo;
        for (int yo = 0; yo < hilos; yo++)
            grupo.emplace_back([&, yo] {
                for (int i = 0; i < cada_uno; i++) {
                    uno.entra(yo);
                    contador = contador + 1;
                    uno.sale(yo);
                }
            });
    }
    return hilos * cada_uno - contador;
}

template <class Algoritmo>
void fila(const char* nombre, int hilos) {
    auto uno = std::make_unique<Algoritmo>();
    std::println("{:22} {:6} bytes {:6.1f} ns {:6} perdidas", nombre,
                 sizeof(Algoritmo), solo(*uno), pierde(*uno, hilos));
}

int main() {
    fila<Peterson>("Peterson, 2 hilos", 2);
    fila<Panaderia<2>>("panadería, 2 hilos", 2);
    fila<Panaderia<8>>("panadería, 8 hilos", 4);
    fila<Panaderia<64>>("panadería, 64 hilos", 4);
    fila<Rapida<64>>("rápida, 64 hilos", 4);
    fila<Cerrojo>("intercambio", 4);
}
