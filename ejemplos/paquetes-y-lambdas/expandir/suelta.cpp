#include <print>

template <typename... Ts>
void mostrar(Ts... n) {
    std::print("{} ", n)...;
}

int main() { mostrar(1, 2, 3); }
