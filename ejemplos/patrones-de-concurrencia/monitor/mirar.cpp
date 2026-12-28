#include <atomic>
#include <print>
#include <string_view>
#include <thread>

#include "monitor.hpp"
#include "sueltos.hpp"

constexpr int JUGADAS = 200'000;

// Cada jugada quita un segundo, así que los dos números suman siempre cero.
int main() {
    RelojSuelto suelto;
    std::atomic<bool> sigue = true;
    bool imposible = false;
    // region: mirones
    std::thread mira{[&] {
        while (sigue)
            if (suelto.segundos() + suelto.jugadas() != 0) imposible = true;
    }};
    for (int i = 0; i < JUGADAS; ++i) suelto.pulsa();
    // endregion
    sigue = false;
    mira.join();
    std::println("un cerrojo por dato: {}",
                 imposible ? "ha visto un reloj imposible" : "todo cuadra");

    Reloj reloj;
    sigue = true;
    imposible = false;
    std::thread otro{[&] {
        while (sigue) {
            const auto [segundos, jugadas] = reloj.mira();
            if (segundos + jugadas != 0) imposible = true;
        }
    }};
    {
        const std::jthread negras{[&] {
            for (int i = 0; i < JUGADAS / 20; ++i) reloj.pulsa(false);
        }};
        for (int i = 0; i < JUGADAS / 20; ++i) reloj.pulsa(true);
    }
    sigue = false;
    otro.join();
    std::println("un monitor:          {}",
                 imposible ? "ha visto un reloj imposible" : "todo cuadra");
}
