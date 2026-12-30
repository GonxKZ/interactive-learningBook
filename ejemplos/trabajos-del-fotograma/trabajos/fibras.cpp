#include <barrier>

#include "trabajos.hpp"

// Varios trabajos a la vez, y cada uno lanza dos y los espera.
void probar(int hilos, int fibras, int padres) {
    Sistema s{hilos, fibras};
    std::atomic<int> hechos = 0;
    std::atomic<bool> todos = false;  // han llegado a esperar a la vez
    std::barrier a_la_vez{padres};
    s.correr([&] {
        // region: padre
        auto hijo = [&] {
            while (!todos) {
                if (s.esperando() == padres + 1) todos = true;
                std::this_thread::yield();
            }
            ++hechos;
        };
        auto padre = [&] {
            a_la_vez.arrive_and_wait();  // todos empiezan juntos
            Contador c;
            s.lanzar({{hijo}, {hijo}}, c);
            s.esperar(c);
        };
        // endregion
        Contador c;
        s.lanzar(std::vector<Trabajo>(static_cast<std::size_t>(padres), {padre}), c);
        s.esperar(c);
    });
    std::println("{} hilos, {} trabajos que esperan: {} hijos hechos, {} fibras",
                 hilos, padres, hechos.load(), s.mas_fibras_a_la_vez());
}

int main() {
    for (int padres : {1, 5, 6}) probar(6, 20, padres);
    probar(6, 12, 6);
}
