#include <iostream>
#include <utility>

// region: funciones
void f(int&) { std::cout << "f(int&)\n"; }
void f(int&&) { std::cout << "f(int&&)\n"; }
// endregion

int main() {
#ifndef TODAS
    // region: llamar
    int&& r = 42;
    f(r);
    // endregion
#else
    // region: todas
    int&& r = 42;
    f(r);
    f(std::move(r));
    f(42);
    // endregion
#endif
}
