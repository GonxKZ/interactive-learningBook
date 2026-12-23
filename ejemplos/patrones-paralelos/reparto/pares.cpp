// Lo mismo con hilos de verdad: hay tantas comparaciones como toca, y nadie hace una dos veces.
#include <algorithm>
#include <atomic>
#include <cstdio>
#include <thread>
#include <vector>

constexpr int ESTRELLAS = 801;

int main() {
    std::atomic<int> siguiente = 0, hechas = 0;
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < 8; ++h)
            equipo.emplace_back([&] {
                // region: pedir
                for (;;) {
                    int desde = siguiente.fetch_add(10);
                    if (desde >= ESTRELLAS) return;
                    int hasta = std::min(desde + 10, ESTRELLAS);
                    for (int i = desde; i < hasta; ++i)
                        for (int j = i + 1; j < ESTRELLAS; ++j)
                            ++hechas;  // aquí se compara la i con la j
                }
                // endregion
            });
    }
    std::printf("%d comparaciones, y hacían falta %d\n", hechas.load(), ESTRELLAS * (ESTRELLAS - 1) / 2);
}
