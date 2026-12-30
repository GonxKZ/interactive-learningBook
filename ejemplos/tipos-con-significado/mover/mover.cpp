#include <print>

struct Particula {
    double x;
    double v;
    double vida;
};

void mover(Particula& p, double dt) {
    p.x = p.x + p.v;
    p.vida = p.vida - dt;
}

int main() {
    Particula p{0, 3, 5};
    for (int paso = 0; paso < 10; ++paso)
        mover(p, 0.1);
    std::println("al cabo de un segundo está en {}", p.x);
}
