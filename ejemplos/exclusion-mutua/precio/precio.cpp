// Cuántas veces se toca la memoria compartida si no hay nadie más.
#include "algoritmos.h"
#include <memory>
#include <print>
#include <thread>
#include <vector>

// Un hilo solo entra y sale una vez.
template <class Algoritmo>
Cuenta solo(Algoritmo& uno) {
    cuenta = {};
    uno.entra(0);
    uno.sale(0);
    return cuenta;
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
    auto [lecturas, escrituras] = solo(*uno);
    std::println("{:22}{:8}{:10}{:12}{:10}", nombre, sizeof(Algoritmo),
                 lecturas, escrituras, pierde(*uno, hilos));
}

int main() {
    std::println("{:22}{:>8}{:>10}{:>12}{:>10}", "", "bytes", "lecturas",
                 "escrituras", "perdidas");
    fila<Peterson>("Peterson, 2 hilos", 2);
    fila<Panaderia<2>>("panadería, 2 hilos", 2);
    fila<Panaderia<8>>("panadería, 8 hilos", 4);
    fila<Panaderia<64>>("panadería, 64 hilos", 4);
    fila<Rapida<64>>("rápida, 64 hilos", 4);
    fila<Cerrojo>("intercambio", 4);
}
