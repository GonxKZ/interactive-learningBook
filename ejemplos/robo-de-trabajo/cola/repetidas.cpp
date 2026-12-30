#include <atomic>
#include <print>
#include <thread>
#include <vector>

#include "cola.h"

// region: prueba
struct Tarea {
    std::atomic<int> veces{0};
};

int main() {
    constexpr std::size_t cuantas = 6'000'000;
    std::vector<Tarea> tareas(cuantas);
    Cola<Tarea> cola;
    std::atomic<bool> fin{false};

    auto ladron = [&] {
        while (!fin)
            if (Tarea* t = cola.roba()) ++t->veces;
    };
    std::vector<std::jthread> ladrones;
    for (int k = 0; k < 3; ++k) ladrones.emplace_back(ladron);

    for (std::size_t n = 0; n < cuantas; n += 3) {
        for (std::size_t k = 0; k < 3; ++k) cola.mete(&tareas[n + k]);
        while (Tarea* t = cola.saca()) ++t->veces;
    }
    fin = true;
    ladrones.clear();
    // endregion

    int perdidas = 0, una = 0, repetidas = 0;
    for (const Tarea& t : tareas) {
        const int v = t.veces;
        ++(v == 0 ? perdidas : v == 1 ? una : repetidas);
    }
    std::println("sin hacer {}, hechas una vez {}, repetidas {}", perdidas,
                 una, repetidas);
}
