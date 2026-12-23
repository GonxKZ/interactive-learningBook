// Lo que cuesta leer cuatro números sin nadie más, en intercambios.
#include "seqlock.h"
#include <algorithm>
#include <chrono>
#include <mutex>
#include <print>
#include <shared_mutex>
#include <thread>

double tarda(auto trabajo) {
    double mejor = 1e9;
    for (int tanda = 0; tanda < 2000; tanda++) {
        auto antes = std::chrono::steady_clock::now();
        for (int i = 0; i < 1000; i++) trabajo();
        std::chrono::duration<double> dura =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, dura.count());
    }
    return mejor;
}

int main() {
    std::jthread([] {}).join(); // con un solo hilo, mutex hace menos
    static std::atomic<int> x;
    static std::mutex uno;
    static std::shared_mutex varios;
    static Seqlock seqlock;
    static Datos datos{1, 2, 3, 4};
    auto usa = [](const Datos& d) { asm volatile("" : : "m"(d)); };
    double intercambio = tarda([] { x.exchange(1); });
    auto fila = [&](const char* nombre, auto trabajo) {
        std::println("{:20}{:4.1f}", nombre, tarda(trabajo) / intercambio);
    };
    fila("mutex", [&] { std::scoped_lock l{uno}; usa(datos); });
    fila("shared_mutex", [&] { std::shared_lock l{varios}; usa(datos); });
    fila("seqlock", [&] { usa(seqlock.lee()); });
}
