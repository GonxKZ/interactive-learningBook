#include <iostream>

// region: clase
struct Fraccion {
    long long num, den;

#ifdef BIEN
    // region: bien
    Fraccion& operator/=(const Fraccion& otra) {
        const long long arriba = num * otra.den;
        den *= otra.num;
        num = arriba;
        return *this;
    }
    // endregion
#else
    // region: mal
    Fraccion& operator/=(const Fraccion& otra) {
        num *= otra.den;
        den *= otra.num;
        return *this;
    }
    // endregion
#endif
};
// endregion

int main() {
    // region: usar
    Fraccion a{2, 3};
    const Fraccion b{2, 3};
    a /= b;
    std::cout << a.num << '/' << a.den << '\n';

    a = {2, 3};
    a /= a;
    std::cout << a.num << '/' << a.den << '\n';
    // endregion
}
