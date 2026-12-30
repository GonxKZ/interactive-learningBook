#include "fraccion.hpp"
#include <algorithm>
#include <vector>

int main() {
    // region: ordenar
    std::vector<Fraccion> tazas{{1, 2}, {3, 4}, {1, 3}, {2, 3}};
    std::ranges::sort(tazas);
    for (const Fraccion& t : tazas) std::cout << t << ' ';
    std::cout << "y la mayor es " << std::ranges::max(tazas) << '\n';
    // endregion
}
