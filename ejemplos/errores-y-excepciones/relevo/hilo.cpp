#include <cstdio>
#include <exception>
#include <stdexcept>
#include <thread>

int leer_puerto(const char*) { throw std::runtime_error("no se abre"); }

int main() {
#ifdef SIN_RECOGER
    // region: sin-recoger
    std::thread lector([] { leer_puerto("falta.conf"); });
    try {
        lector.join();
    } catch (const std::exception& e) {
        std::printf("atrapada: %s\n", e.what());
    }
    // endregion
#else
    // region: recoger
    std::exception_ptr guardada;
    std::thread lector([&] {
        try {
            leer_puerto("falta.conf");
        } catch (...) {
            guardada = std::current_exception();
        }
    });
    lector.join();
    try {
        if (guardada) std::rethrow_exception(guardada);
    } catch (const std::exception& e) {
        std::printf("atrapada en el hilo principal: %s\n", e.what());
    }
    // endregion
#endif
}
