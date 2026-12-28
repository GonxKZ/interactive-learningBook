#include <print>
#include <thread>
#include <vector>
#include "cola.h"

constexpr int parejas = 4;
constexpr long cada_uno = 500'000;

int main() {
    Cola cola;
    std::vector<std::atomic<int>> veces(parejas * cada_uno);
    std::atomic<long> salen = 0, desordenados = 0;
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < parejas; ++h) {
            equipo.emplace_back([&, h] {
                for (long k = 0; k < cada_uno; ++k)
                    while (!cola.mete(h * cada_uno + k))
                        std::this_thread::yield();
            });
            equipo.emplace_back([&] {
                // El último que ha visto de cada uno de los que meten.
                std::vector<long> visto(parejas, -1);
                while (salen.load() < parejas * cada_uno) {
                    std::optional<long> v = cola.saca();
                    if (!v) {
                        std::this_thread::yield();
                        continue;
                    }
                    ++salen;
                    ++veces[*v];
                    long& antes = visto[*v / cada_uno];
                    if (*v % cada_uno <= antes) ++desordenados;
                    antes = *v % cada_uno;
                }
            });
        }
    }
    long bien = 0;
    for (auto& v : veces) bien += v == 1;
    std::println("metidos          {:>9}", parejas * cada_uno);
    std::println("sacados una vez  {:>9}", bien);
    std::println("fuera de orden   {:>9}", desordenados.load());
    std::println("ayudas           {:>9}", cola.ayudas.load());
}
