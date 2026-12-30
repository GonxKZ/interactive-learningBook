#include <chrono>
#include <future>
#include <print>
#include <thread>
using namespace std::chrono_literals;
using reloj = std::chrono::steady_clock;

void espera() { std::this_thread::sleep_for(300ms); }

template <class F>
double segundos(F haz) {
    auto antes = reloj::now();
    haz();
    return std::chrono::duration<double>(reloj::now() - antes).count();
}

int main() {
    // region: las-dos
    double sueltas = segundos([] {
        (void)std::async(std::launch::async, espera);
        (void)std::async(std::launch::async, espera);
    });
    double guardadas = segundos([] {
        auto una = std::async(std::launch::async, espera);
        auto otra = std::async(std::launch::async, espera);
    });
    // endregion
    std::println("sin guardar el futuro: {:.1f} s", sueltas);
    std::println("guardando los dos:     {:.1f} s", guardadas);
}
