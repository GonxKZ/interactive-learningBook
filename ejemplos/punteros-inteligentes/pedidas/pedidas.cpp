#include <memory>

#include "pedir.hpp"

struct Particula {
    double x, v;
};

int main() {
    // region: usar
    std::puts("shared_ptr<Particula>(new Particula)");
    { std::shared_ptr<Particula> p(new Particula{0, 1}); }

    std::puts("make_shared<Particula>()");
    { auto p = std::make_shared<Particula>(0.0, 1.0); }
    // endregion
}
