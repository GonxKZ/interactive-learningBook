#include <algorithm>
#include <atomic>
#include <print>
#include <thread>

std::atomic<long> puerta_a = 0;
std::atomic<long> puerta_b = 0;

// region: dentro
long dentro() { return puerta_a.load() + puerta_b.load(); }
// endregion

int main() {
    // Una persona entra por A y sale por B, muchas veces seguidas.
    std::jthread visita([](std::stop_token para) {
        while (!para.stop_requested()) {
            ++puerta_a;
            --puerta_b;
        }
    });
    // Lee hasta que sale mil veces algo que no puede ser.
    long lecturas = 0;
    long menor = 0;
    for (int imposibles = 0; imposibles < 1000; ++lecturas) {
        long hay = dentro();
        if (hay < 0) ++imposibles;
        menor = std::min(menor, hay);
    }
    std::println("mil veces menos de cero en {} lecturas", lecturas);
    std::println("la menor, {}", menor);
}
