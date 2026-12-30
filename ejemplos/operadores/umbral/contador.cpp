#include <algorithm>
#include <functional>
#include <iostream>
#include <vector>

// region: clase
struct Contador {
    int veces = 0;
    void operator()(double) { ++veces; }
};
// endregion

int main() {
    // region: usar
    const std::vector<double> alturas{10, 9.5, 8.1, 7.2, 6.4};

    Contador c;
    const Contador devuelto = std::for_each(alturas.begin(), alturas.end(), c);
    std::cout << "c ha contado " << c.veces << ", y el que devuelve, " << devuelto.veces << '\n';

    std::for_each(alturas.begin(), alturas.end(), std::ref(c));
    std::cout << "con std::ref, c ha contado " << c.veces << '\n';
    // endregion
}
