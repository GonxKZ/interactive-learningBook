#include <iostream>

// region: clase
struct Fraccion {
    long long num, den;
    Fraccion(long long n, long long d = 1) : num(n), den(d) {}

    friend Fraccion operator+(const Fraccion& a, const Fraccion& b) {
        return {a.num * b.den + b.num * a.den, a.den * b.den};
    }
#ifdef EXPLICITA
    // region: explicita
    explicit operator double() const { return double(num) / double(den); }
    // endregion
#else
    // region: implicita
    operator double() const { return double(num) / double(den); }
    // endregion
#endif
};
// endregion

int main() {
    // region: usar
    const Fraccion mitad{1, 2};
    const Fraccion r = mitad + 1;
    std::cout << r.num << '/' << r.den << ' ' << double(r) << '\n';
    // endregion
}
