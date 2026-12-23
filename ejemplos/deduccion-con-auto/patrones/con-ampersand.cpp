#include <print>
#include "tipo.hpp"

int doble(int n) { return 2 * n; }

int main() {
    int nota = 7;
    int const fija = 10;
    int datos[3]{4, 6, 8};

    auto& a = nota;
    auto& b = fija;
    auto& c = datos;
    auto& d = doble;
    std::println("{}\n{}\n{}\n{}", tipo<decltype(a)>(), tipo<decltype(b)>(),
                 tipo<decltype(c)>(), tipo<decltype(d)>());
}
