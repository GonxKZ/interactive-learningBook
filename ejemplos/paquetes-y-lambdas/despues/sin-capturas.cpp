#include <print>

int main() {
    auto pasa = [](double x) { return x > 10; };
    bool (*puntero)(double) = pasa;

    std::println("ocupa {} byte, y el puntero, {}", sizeof pasa, sizeof puntero);
    std::println("{} {}", pasa(12), puntero(3));
}
