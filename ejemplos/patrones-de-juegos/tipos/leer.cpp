#include <cstdlib>
#include <print>

#include "tipos.hpp"

struct Clase {
    virtual ~Clase() = default;
    virtual int velocidad() const = 0;
};
struct Bombardero final : Clase {
    int velocidad() const override { return 4; }
};

// region: tres
[[gnu::noipa]] int con_clase(const Clase& d) { return d.velocidad(); }
[[gnu::noipa]] int copiada(const Dron& d) { return *d.tipo->velocidad; }
[[gnu::noipa]] int preguntada(const Dron& d) { return velocidad(*d.tipo); }
// endregion

int main(int, char** argv) {
    std::istringstream a{"dron - 40 6 x\npesado dron 90 - -\nagil pesado - - -"};
    std::istringstream b{a.str()};
    const auto preguntan = lee(a, false), copian = lee(b, true);
    const Dron uno{&preguntan[2], 40}, otro{&copian[2], 40};
    const Bombardero clase;
    long total = 0;
    for (int i = 0; i < std::atoi(argv[2]); ++i) {
        switch (argv[1][0]) {
        case 'c': total += con_clase(clase); break;
        case 'd': total += copiada(otro); break;
        case 'p': total += preguntada(uno); break;
        }
    }
    std::println("{}", total);
}
