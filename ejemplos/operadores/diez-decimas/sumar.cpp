#include "fraccion.hpp"
#include <iomanip>

// region: sumar
template <class T>
T diez_veces(T paso) {
    T total = 0;
    for (int i = 0; i < 10; ++i) total = total + paso;
    return total;
}
// endregion

int main() {
    std::cout << std::boolalpha << std::setprecision(17);
    // region: probar
    const auto con_double = diez_veces(0.1);
    std::cout << con_double << "  ¿es 1? " << (con_double == 1) << '\n';

    const auto con_fraccion = diez_veces(Fraccion(1, 10));
    std::cout << con_fraccion << "  ¿es 1? " << (con_fraccion == 1) << '\n';
    // endregion
}
