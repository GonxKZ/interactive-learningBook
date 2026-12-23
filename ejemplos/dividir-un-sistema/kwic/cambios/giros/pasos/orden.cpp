#include <algorithm>
#include "comun.hpp"

void ordenar(const Texto&, std::vector<Giro>& giros) {
    std::ranges::stable_sort(giros);
}
