#include <cstdio>
#include <string>
#include <typeinfo>

// region: caja
template <class T>
struct Caja {
    T dato;
    __attribute__((noinline)) const T& dame() const { return dato; }
};
// endregion

int main() {
    // region: uso
    Caja<int> fecha{1945};
    Caja<double> kilos{27000.0};
    Caja<std::string> nombre{"ENIAC"};
    std::printf("%d %.0f\n", fecha.dame(), kilos.dame());
    std::printf("%s\n", nombre.dame().c_str());
    std::printf("%zu %zu %zu\n", sizeof fecha, sizeof kilos, sizeof nombre);
    bool misma = typeid(fecha) == typeid(kilos);
    std::printf("%s\n", misma ? "la misma clase" : "clases distintas");
    // endregion
}
