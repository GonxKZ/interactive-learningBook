#include <print>

struct Particula {
    int x;
};

// region: metodo
void intercambia(Particula& p, Particula& q) {
    Particula hueco = p;
    p = q;
    q = hueco;
}
// endregion

int main() {
    Particula a{10};
    Particula b{20};
    intercambia(a, b);
    std::println("a está en {}", a.x);
    std::println("b está en {}", b.x);
}
