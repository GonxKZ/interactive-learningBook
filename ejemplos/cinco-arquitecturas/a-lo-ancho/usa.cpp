#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <random>
#include <vector>

#include "humo.hpp"

int main(int, char** argv) {  // con|sin fotogramas
    constexpr std::size_t N = 4096;
    const float lado = 32;
    std::mt19937 azar{7};
    std::vector<float> x(N), y(N), vx(N), vy(N);
    for (std::size_t i = 0; i < N; ++i) {
        x[i] = float(azar() % 4096) / 128, y[i] = float(azar() % 4096) / 128;
        vx[i] = float(azar() % 1024) - 512, vy[i] = float(azar() % 1024) - 512;
    }
    const Humo h{N, x.data(), y.data(), vx.data(), vy.data()};
    for (int f = 0; f < std::atoi(argv[2]); ++f)
        (argv[1][0] == 'c' ? con_saltos : sin_saltos)(h, lado);
    std::uint64_t huella = 14695981039346656037U;
    for (const auto* v : {&x, &y, &vx, &vy})
        for (const float f : *v)
            huella = (huella ^ std::bit_cast<std::uint32_t>(f)) * 1099511628211U;
    std::println("{:016x}", huella);
}
