#include "fraccion.hpp"
#include <vector>

int main() {
    // region: tazas
    const std::vector<Fraccion> tazas{{1, 2}, {1, 3}, {1, 4}};

    std::cout << 1 + tazas[2];
    std::cout << '\n';
    operator<<(std::cout, operator+(Fraccion(1), tazas.operator[](2)));
    std::cout << '\n';
    // endregion
}
