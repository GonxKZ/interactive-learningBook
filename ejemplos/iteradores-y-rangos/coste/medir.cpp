#include <algorithm>
#include <chrono>
#include <print>
#include <random>
#include <span>
#include <vector>

long con_vistas(std::span<int const> v);
long a_mano(std::span<int const> v);

using Suma = long (*)(std::span<int const>);

double mejor_de_cien(Suma suma, std::span<int const> v) {
    double mejor = 1e9;
    for (int vez = 0; vez < 100; ++vez) {
        auto antes = std::chrono::steady_clock::now();
        long volatile total = suma(v);
        std::chrono::duration<double> tarda =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, tarda.count());
        (void)total;
    }
    return mejor;
}

int main() {
    std::mt19937 azar{7};
    std::vector<int> v(1'000'000);
    for (int& n : v) n = int(azar() % 1000);
    std::println("{}", con_vistas(v) == a_mano(v));
    auto cuesta = [&](char const* que) {
        double vista = mejor_de_cien(con_vistas, v);
        double bucle = mejor_de_cien(a_mano, v);
        std::println("{:13} vista / bucle = {:.1f}", que, vista / bucle);
    };
    cuesta("barajados");
    std::ranges::partition(v, [](int n) { return n % 2 == 0; });
    cuesta("pares delante");
}
