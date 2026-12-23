#include <print>

struct Particula {
    int x;
    int v;
};

int main() {
    Particula p{7, 3};
    p.x = p.x + p.x;
    std::println("está en {}", p.x);
}
