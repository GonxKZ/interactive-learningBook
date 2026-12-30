#include <print>

constexpr int sumar() {
    int i = 1;
    return ++i + ++i;
}

int main() {
    constexpr int al_compilar = sumar();
    std::println("{} {}", al_compilar, sumar());
}
