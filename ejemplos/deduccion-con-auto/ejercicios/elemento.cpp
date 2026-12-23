#include <print>
#include <vector>
#include "tipo.hpp"

decltype(auto) elemento(auto& v, std::size_t i) { return v[i]; }

int main() {
    std::vector<int> notas{4, 6, 8};
    std::vector<int> const fijas{4, 6, 8};
    std::vector<bool> aprobados{true, false};

    elemento(notas, 0) = 10;
    std::println("{}", notas[0]);
    std::println("{}", tipo<decltype(elemento(notas, 0))>());
    std::println("{}", tipo<decltype(elemento(fijas, 0))>());
    std::println("{}", tipo<decltype(elemento(aprobados, 0))>());
}
