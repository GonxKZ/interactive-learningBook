#include <array>
#include <print>

int main() {
    // region: anillo
    std::array<int, 8> sitio{};
    unsigned cabeza = 0, cola = 0;
    const auto pon = [&](int x) { sitio[cola] = x, cola = (cola + 1) % 8; };
    const auto saca = [&] { cabeza = (cabeza + 1) % 8; };
    for (int i = 1; i <= 5; ++i) pon(i);
    for (int i = 0; i < 3; ++i) saca();
    for (int i = 6; i <= 10; ++i) pon(i);
    for (int i = 0; i < 5; ++i) saca();
    // endregion
    for (const int x : sitio) std::print("{:>3}", x);
    std::println("\ncabeza {}, cola {}, esperan {}", cabeza, cola,
                 (cola + 8 - cabeza) % 8);
}
