#include <print>

struct Particula {
    int x;
    int v;
};

int main() {
    // region: copia
    Particula p{0, 3};
    Particula otra = p;
    otra.x = 100;
    std::println("p.x = {}, otra.x = {}", p.x, otra.x);
    // endregion
}
