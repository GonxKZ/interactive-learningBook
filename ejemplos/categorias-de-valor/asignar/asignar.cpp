#include <iostream>

int main() {
    // region: raras
    int a = 1, b = 2;
    ++a = 5;
    (a > b ? a : b) = 7;
    (a = b) = 9;
    // endregion
    std::cout << a << ' ' << b << '\n';
#ifdef DESPUES
    a++ = 5;
#endif
}
