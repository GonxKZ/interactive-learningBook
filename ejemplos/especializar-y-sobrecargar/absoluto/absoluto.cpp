#include <cstdlib>
#include <print>

template <typename T>
T distancia(T a, T b) {
    return std::abs(a - b);
}

int main() {
    std::println("{} y {}", std::abs(-2), std::abs(-2.7));
    std::println("{} y {}", distancia(3, 5), distancia(1.5, 4.0));
}
