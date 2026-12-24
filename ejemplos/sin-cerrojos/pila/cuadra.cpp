#include <algorithm>
#include <print>
#include <thread>
#include <vector>
#include "pilas.h"

constexpr int por_hilo = 500'000;

int main() {
    std::println("hilos   sacados una vez     repite de media  lo peor");
    for (int hilos : {1, 2, 4, 8}) {
        std::vector<Nodo> nodos(hilos * por_hilo);
        std::vector<int> veces(nodos.size());
        std::vector<long> repite(hilos), peor(hilos);
        Pila pila;
        // region: hilo
        auto hilo = [&](int h) {
            long total = 0, maximo = 0;
            for (int k = 0; k < por_hilo; ++k) {
                Nodo& n = nodos[h * por_hilo + k];
                n.valor = h * por_hilo + k;
                Nodo* sale;
                for (int r : {pila.mete(&n), pila.saca(sale)}) {
                    total += r;
                    maximo = std::max<long>(maximo, r);
                }
                ++veces[sale->valor];
            }
            repite[h] = total;
            peor[h] = maximo;
        };
        // endregion
        {
            std::vector<std::jthread> equipo;
            for (int h = 0; h < hilos; ++h) equipo.emplace_back(hilo, h);
        }
        long total = 0;
        for (long r : repite) total += r;
        std::println("{:>5}{:>10} de {:<10}{:>12.2f}{:>9}", hilos,
                     std::ranges::count(veces, 1), veces.size(),
                     static_cast<double>(total) / (2.0 * hilos * por_hilo),
                     std::ranges::max(peor));
    }
}
