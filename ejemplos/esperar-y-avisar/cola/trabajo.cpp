#include "cola.h"
#include <atomic>
#include <print>
#include <thread>
#include <vector>

int main() {
    // region: principal
    Cola<int, 8> cola;
    std::atomic<long> recibidos = 0, suma = 0;
    {
        std::vector<std::jthread> sacan;
        for (int i = 0; i < 4; i++) sacan.emplace_back([&] {
            while (auto n = cola.saca()) recibidos++, suma += *n;
        });
        {
            std::vector<std::jthread> meten;
            for (int i = 0; i < 3; i++) meten.emplace_back([&] {
                for (int n = 1; n <= 100'000; n++) cola.mete(n);
            });
        } // aquí ya han acabado los tres
        cola.cierra();
    } // y aquí, los cuatro
    // endregion
    std::println("recibidos {}, suman {}", recibidos.load(), suma.load());
}
