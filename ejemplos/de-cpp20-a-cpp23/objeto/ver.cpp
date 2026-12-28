#include <print>
#include <utility>

// region: ver
struct Contador {
    int cuenta = 0;
    void incrementar(this Contador &yo) { yo.cuenta++; }
    Contador mas(this Contador yo, int cuanto) {  // recibe una copia
        yo.cuenta += cuanto;
        return yo;
    }
};

int main() {
    Contador c;
    c.incrementar();
    Contador d = c.mas(10);
    std::println("c vale {} y d, {}", c.cuenta, d.cuenta);
}
// endregion
