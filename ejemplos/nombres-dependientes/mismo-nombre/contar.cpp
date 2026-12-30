#include <algorithm>
#include <print>
#include <vector>

long contar(std::vector<int> const& lista) {
    return std::ranges::count(lista, 7);
}

int main() {
    std::vector lista{7, 3, 7};
#ifdef OTRO
    long veces = contar(lista);
    std::println("{}", veces);
#else
    long contar = contar(lista);
    std::println("{}", contar);
#endif
}
