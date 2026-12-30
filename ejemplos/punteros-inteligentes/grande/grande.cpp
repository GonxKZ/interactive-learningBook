#include <memory>

#include "pedir.hpp"

// region: textura
struct Textura {
    char puntos[1000] = {};
    ~Textura() { std::puts("    muere la textura"); }
};
// endregion

int main() {
    // region: usar
    std::puts("nace");
    auto dueno = std::make_shared<Textura>();
    std::weak_ptr<Textura> mira = dueno;
    std::puts("se va el dueño");
    dueno.reset();
    std::puts("se va el que miraba");
    mira.reset();
    // endregion
}
