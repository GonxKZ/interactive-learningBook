#include "bloques.hpp"

// region: clase
struct Estela {
    std::size_t n;
    double* y;

    explicit Estela(std::size_t cuantas) : n{cuantas}, y{bloques.pedir(cuantas)} {}
    ~Estela() { bloques.soltar(y); }
};
// endregion

int main() {
    // region: asignar
    std::println("nace a");
    Estela a{3};
    std::println("nace b");
    Estela b{3};
    std::println("b = a");
    b = a;
    std::println("a tiene el bloque {} y b, el {}", bloques.cual(a.y), bloques.cual(b.y));
    std::println("se acaba el programa");
    // endregion
}
