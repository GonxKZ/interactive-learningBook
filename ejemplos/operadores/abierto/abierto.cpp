#include <iostream>

// region: clases
struct Suelto {
    int numero;
    operator bool() const { return numero >= 0; }
};
struct Cuidadoso {
    int numero;
    explicit operator bool() const { return numero >= 0; }
};
// endregion

int main() {
    // region: usar
    const Suelto a{7}, b{12};
    std::cout << a + b << ' ' << (a == b) << '\n';

    const Cuidadoso c{7}, d{-1};
    if (c && !d) std::cout << "solo está abierto el primero\n";
#ifdef SUMAR
    std::cout << c + d << '\n';
#endif
    // endregion
}
