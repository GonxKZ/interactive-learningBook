#include <print>

struct Particula {
    int x;
    int v;

    void mover() {
        this->x = this->x + this->v;
    }
};

int main() {
    Particula p{0, 3};
    for (int paso = 1; paso <= 3; paso++) {
        p.mover();
        std::println("paso {}: x = {}", paso, p.x);
    }
    return 0;
}
