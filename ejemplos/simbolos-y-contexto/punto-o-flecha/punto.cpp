#include <memory>
#include <print>

struct Punto {
    int x, y;
};

int main() {
    auto p = std::make_unique<Punto>(3, 4);
    std::println("{}", p->x);
    std::println("{}", p.x);
}
