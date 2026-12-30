#include "fraccion.hpp"
#include <print>

int main() {
    Fraccion f{1, 65536};
    f.repartir(65536);
    std::println("{}", f.de(1000));
}
