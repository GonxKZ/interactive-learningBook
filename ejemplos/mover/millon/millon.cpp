#include <cstdio>
#include <utility>
#include <vector>

#include "pedir.hpp"

// region: crear
std::vector<double> crear() {
    std::vector<double> v(1'000'000);
    return v;
}
// endregion

int main() {
    desde_antes();
    // region: usar
    std::vector<double> a = crear();
    std::printf("a  %zu bytes\n", desde_antes());

    std::vector<double> b = std::move(a);
    std::printf("b  %zu bytes\n", desde_antes());

    const std::vector<double> c = std::move(b);
    std::printf("c  %zu bytes\n", desde_antes());

    std::vector<double> d = std::move(c);
    std::printf("d  %zu bytes\n", desde_antes());
    // endregion
}
