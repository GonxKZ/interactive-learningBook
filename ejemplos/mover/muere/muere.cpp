#include <iostream>
#include <utility>

// region: ficha
struct Ficha {
    int* p = new int(7);
    Ficha() = default;
    Ficha(Ficha&& o) noexcept : p(std::exchange(o.p, nullptr)) {}
    ~Ficha() {
        std::cout << (p != nullptr ? "suelta su memoria\n" : "no tenía nada que soltar\n");
        delete p;
    }
};
// endregion

int main() {
    // region: usar
    Ficha a;
    Ficha b = std::move(a);
    // endregion
}
