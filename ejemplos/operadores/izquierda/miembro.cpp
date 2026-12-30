#include <iostream>

// region: clase
struct Fraccion {
    long long num, den;
    Fraccion(long long n, long long d = 1) : num(n), den(d) {}

    Fraccion operator+(const Fraccion& b) const {
        return {num * b.den + b.num * den, den * b.den};
    }
};
// endregion

int main() {
    const Fraccion mitad{1, 2};
#ifdef AL_REVES
    // region: al-reves
    const Fraccion r = 1 + mitad;
    // endregion
#else
    // region: derecho
    const Fraccion r = mitad + 1;
    // endregion
#endif
    std::cout << r.num << '/' << r.den << '\n';
}
