// Una sala con cien sitios y ocho hilos que quieren entrar.
#include <atomic>
#include <print>
#include <thread>
#include <vector>

constexpr int aforo = 100;
std::atomic<int> dentro;
std::atomic<long> han_entrado, llena;

// region: entra
bool entra_si_cabe() {
    int visto = dentro.load();
    while (visto < aforo)
        if (dentro.compare_exchange_weak(visto, visto + 1)) return true;
    return false;
}
// endregion

int main() {
    std::atomic<int> maximo = 0;
    {
        std::vector<std::jthread> hilos;
        for (int h = 0; h < 8; h++)
            hilos.emplace_back([&] {
                for (int i = 0; i < 1'000'000; i++) {
                    if (entra_si_cabe()) han_entrado++;
                    else llena++;
                    int ahora = dentro.load(), visto = maximo.load();
                    while (ahora > visto &&
                           !maximo.compare_exchange_weak(visto, ahora)) {}
                    // De vez en cuando sale uno de los que están dentro.
                    if (i % 3 == 0 && dentro.fetch_sub(1) <= 0) dentro++;
                }
            });
    }
    std::println("lo más lleno que ha estado: {}", maximo.load());
    std::println("rechazados: {}", llena > 0 ? "sí" : "no");
}
