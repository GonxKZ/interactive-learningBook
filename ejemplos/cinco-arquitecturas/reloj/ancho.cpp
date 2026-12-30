#include <algorithm>
#include <chrono>
#include <print>
#include <random>
#include <vector>

#include "humo.hpp"

int main() {
    std::println("{:<12}{:>9}{:>9}", "partículas", "con if", "sin if");
    for (const std::size_t n : {std::size_t{1'000}, std::size_t{10'000}, std::size_t{100'000}}) {
        std::print("{:<12}", n);
        for (auto* mueve : {con_saltos, sin_saltos}) {
            std::mt19937 azar{7};
            std::vector<float> x(n), y(n), vx(n), vy(n);
            for (std::size_t i = 0; i < n; ++i) {
                x[i] = float(azar() % 4096) / 128, y[i] = float(azar() % 4096) / 128;
                vx[i] = float(azar() % 1024) / 256 - 2, vy[i] = float(azar() % 1024) / 256 - 2;
            }
            using Reloj = std::chrono::steady_clock;
            double mejor = 1e30;
            for (int vez = 0; vez < 200; ++vez) {
                const auto empieza = Reloj::now();
                for (std::size_t k = 0; k < 100'000 / n; ++k)
                    mueve({n, x.data(), y.data(), vx.data(), vy.data()}, 32);
                const std::chrono::duration<double, std::nano> pasa = Reloj::now() - empieza;
                mejor = std::min(mejor, pasa.count() / 100'000);
            }
            std::print("{:>9.2f}", mejor);
        }
        std::println("");
    }
}
