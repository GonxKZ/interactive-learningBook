#include "contador.hpp"
#include <print>

// region: copias
int main() {
    auto uno = pares();
    auto otro = uno;  // se copia la dirección, y corutina sigue habiendo una

    uno.resume();
    otro.resume();
    std::println("uno da {} y otro, {}", uno.promise().actual, otro.promise().actual);
    std::println("¿son iguales? {}", uno == otro);
    std::println("ocupa {} bytes", sizeof uno);
#ifndef SIN_DESTRUIR
    uno.destroy();
#endif
}
// endregion
