#include <iostream>
#include <utility>

int main() {
    // region: pedir
    int n = 5;
    int* a = &n;
#ifdef XVALUE
    int* b = &std::move(n);
#endif
#ifdef PRVALUE
    int* c = &42;
#endif
    // endregion
    std::cout << *a << '\n';
}
