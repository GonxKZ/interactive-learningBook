#include <print>

auto area(auto ancho, auto alto) -> decltype(ancho * alto) {
    return ancho * alto;
}

int main() {
    std::println("{}", area(3, 2.5));
}
