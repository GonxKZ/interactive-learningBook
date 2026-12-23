#include <iostream>

int main() {
#ifndef DOBLE
    // region: largo
    int n = 3;
    const long& r = n;
    n = 8;
    std::cout << r << '\n';
    // endregion
#else
    // region: doble
    int m = 3;
    double&& d = m;  // `m` es un lvalue
    d = 7.5;
    std::cout << m << ' ' << d << '\n';
    // endregion
#endif
}
