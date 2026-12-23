#include "fraccion.hpp"

// region: puerta
struct Estricta {
    int n = 0;
    Estricta& operator=(const Estricta&) & = default;
    friend Estricta operator+(Estricta a, Estricta b) { return {a.n + b.n}; }
};
// endregion

int main() {
    // region: usar
    Fraccion a(1, 2), b(1, 3), c;
    a + b = c;
    c = b = a;
    std::cout << a << ' ' << b << ' ' << c << '\n';
    // endregion
#ifdef ESTRICTA
    // region: estricta
    Estricta x, y, z;
    x + y = z;
    // endregion
#endif
}
