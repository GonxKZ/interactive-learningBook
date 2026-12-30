#include "fraccion.hpp"

int main() {
    // region: avanzar
    Fraccion f(1, 2);
    std::cout << "++f vale " << ++f;
    std::cout << " y f queda en " << f << '\n';

    std::cout << "f++ vale " << f++;
    std::cout << " y f queda en " << f << '\n';
    // endregion
}
