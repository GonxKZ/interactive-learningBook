#include <memory>

#include "pedir.hpp"

struct Textura {
    char puntos[1000] = {};
    ~Textura() { std::puts("    muere la textura"); }
};

int main() {
#ifdef APARTE
    std::shared_ptr<Textura> p(new Textura);
#else
    auto p = std::make_shared<Textura>();
#endif
    std::weak_ptr<Textura> w = p;
    std::puts("se va el dueño");
    p.reset();
    std::puts("se va el que miraba");
    w.reset();
}
