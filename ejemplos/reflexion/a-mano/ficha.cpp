#include <cstddef>
#include <print>

// region: particula
struct Particula {
    float x, y;
    int vecinas;
    double masa;
};
// endregion

int main() {
    // region: una-a-una
    std::println("{:7} {:7} byte {:2}, mide {}", "x", "float", offsetof(Particula, x), sizeof(Particula::x));
    std::println("{:7} {:7} byte {:2}, mide {}", "y", "float", offsetof(Particula, y), sizeof(Particula::y));
    std::println("{:7} {:7} byte {:2}, mide {}", "vecinas", "int", offsetof(Particula, vecinas), sizeof(Particula::vecinas));
    std::println("{:7} {:7} byte {:2}, mide {}", "masa", "double", offsetof(Particula, masa), sizeof(Particula::masa));
    // endregion
}
