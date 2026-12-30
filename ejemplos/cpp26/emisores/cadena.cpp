#include "emisores.hpp"

#include <cstdio>
#include <stdexcept>

int main() {
    const auto principal = std::this_thread::get_id();
    const auto donde = [principal] { return std::this_thread::get_id() == principal ? "el hilo de main" : "otro hilo"; };

    // region: cadena
    auto empieza = schedule(EnOtroHilo{});
    auto trece = then(empieza, [=] { return std::printf("cuento en %s\n", donde()), 13; });
    auto suma = then(trece, [](int x) { return x + 42; });
    std::printf("todo preparado en %s\n", donde());
    const int total = sync_wait(suma);
    std::printf("%d, de vuelta en %s\n", total, donde());
    // endregion

    // region: falla
    auto falla = then(suma, [](int x) { return x > 50 ? throw std::runtime_error("demasiado") : x; });
    auto no_llega = then(falla, [](int x) { return std::puts("por aquí no se pasa"), x; });
    try {
        sync_wait(no_llega);
    } catch (const std::exception& error) {
        std::printf("en %s se recoge: %s\n", donde(), error.what());
    }
    // endregion
}
