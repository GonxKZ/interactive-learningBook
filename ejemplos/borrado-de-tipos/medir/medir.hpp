#pragma once
#include <algorithm>
#include <chrono>

template <typename F>
double mejor_de(int veces, F f) {
    double mejor = 1e300;
    for (int i = 0; i < veces; ++i) {
        auto antes = std::chrono::steady_clock::now();
        f();
        std::chrono::duration<double, std::nano> d =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, d.count());
    }
    return mejor;
}
