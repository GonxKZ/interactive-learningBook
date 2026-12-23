#include <iostream>

struct Fraccion {
    long long num, den;
#ifdef AMIGA
    // region: amiga
    friend bool operator==(const Fraccion& a, const Fraccion& b) {
        return a.num * b.den == b.num * a.den;
    }
    // endregion
#endif
};

#ifndef AMIGA
// region: libre
bool operator==(const Fraccion& a, const Fraccion& b) {
    return a.num * b.den == b.num * a.den;
}
// endregion
#endif

// region: usar
struct Compas {
    int pulsos, figura;
    operator Fraccion() const { return {pulsos, figura}; }
};

int main() {
    const Compas tres_por_cuatro{3, 4}, seis_por_ocho{6, 8};
    std::cout << std::boolalpha << (tres_por_cuatro == seis_por_ocho) << '\n';
}
// endregion
