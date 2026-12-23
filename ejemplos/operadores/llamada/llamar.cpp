#include "fraccion.hpp"

int main() {
    // region: llamar
    Fraccion a(1, 2), b(1, 3);
    std::cout << a + b << "   " << operator+(a, b) << '\n';

    a += b;
    a.operator+=(b);
    std::cout << a << '\n';

    operator<<(std::cout, b).put('\n');
    // endregion
}
