#include <algorithm>
#include <chrono>
#include <cstdio>
#include <thread>
#include <vector>
#include "bucles.h"

constexpr long n = 64'000'000;

// region: mide
// El menor tiempo de cinco, en milésimas de segundo.
template <class F>
double mide(int hilos, F f) {
    double mejor = 1e30;
    for (int vez = 0; vez < 5; vez++) {
        auto antes = std::chrono::steady_clock::now();
        {
            std::vector<std::jthread> todos;
            for (int h = 0; h < hilos; h++) todos.emplace_back(f, n * h / hilos, n * (h + 1) / hilos);
        }  // aquí se espera a que acaben
        std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, ms.count());
    }
    return mejor;
}
// endregion

int main() {
    std::vector<float> x(n), y(n);
    for (long i = 0; i < n; i++) x[i] = i % 1000 / 1000.0f;
    auto uno = [&](long a, long b) { recibido(&x[a], &y[a], b - a, 10); };
    auto otro = [&](long a, long b) { fijo(&x[a], &y[a], b - a); };
    std::printf("recibido, 1 hilo    %6.1f ms\n", mide(1, uno));
    for (int hilos : {1, 8, 16}) std::printf("fijo, %2d hilos      %6.1f ms\n", hilos, mide(hilos, otro));
}
