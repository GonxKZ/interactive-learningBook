#include <print>
#include <thread>
#include <vector>
#include "contadas.h"

constexpr int hilos = 4;
constexpr int veces = 2'000'000;

template <class Pila>
void prueba(const char* nombre) {
    Pila pila;
    for (std::uint32_t n = 1; n <= nodos; ++n) pila.mete(n);

    // region: hilo
    std::array<std::atomic<bool>, nodos + 1> en_uso{};
    std::atomic<long> repetidos = 0;
    auto hilo = [&] {
        for (int k = 0; k < veces; ++k) {
            std::uint32_t n = pila.saca();
            if (n == 0) continue;
            // Si ya lo tenía otro, los dos creen que es suyo.
            if (en_uso[n].exchange(true)) ++repetidos;
            en_uso[n].store(false);
            pila.mete(n);
        }
    };
    // endregion
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < hilos; ++h) equipo.emplace_back(hilo);
    }

    // region: contar
    std::array<bool, nodos + 1> visto{};
    std::uint32_t quedan = 0;
    std::uint32_t n = pila.primero();
    for (; n != 0 && !visto[n]; n = sig[n].load()) {
        visto[n] = true;
        ++quedan;
    }
    std::println("{:13} quedan {:>2} de {}, {} el mismo en dos hilos{}",
                 nombre, quedan, nodos, repetidos.load(),
                 n != 0 ? ", y da vueltas" : "");
    // endregion
}

int main() {
    prueba<PilaSola>("sin contador");
    prueba<PilaContada>("con contador");
}
