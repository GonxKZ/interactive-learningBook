#include <iostream>

struct Fraccion {
    long long num, den;
};

Fraccion operator+(Fraccion f, long long n) { return {f.num + n * f.den, f.den}; }

// region: elevar
Fraccion operator^(Fraccion f, long long n) {
    Fraccion r{1, 1};
    for (; n > 0; --n) r = {r.num * f.num, r.den * f.den};
    return r;
}
// endregion

int main() {
    const Fraccion mitad{1, 2};
    // region: probar
    const Fraccion r = mitad ^ 2 + 1;
    // endregion
    std::cout << r.num << '/' << r.den << '\n';
}
