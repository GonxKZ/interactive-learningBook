#include <print>

struct Particula {
    int x;
    int v;

    void mover() {
        x = x + v;
    }
};

int main() {
    const Particula p{0, 3};
    for (int paso = 1; paso <= 3; paso++) {
        p.mover();
        std::println("paso {}: x = {}", paso, p.x);
    }
}
