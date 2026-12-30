#include <bit>
#include <print>

[[gnu::noinline]] bool menor_que_uno(int edad) { return edad < 1; }
[[gnu::noinline]] bool menor_que_uno(unsigned edad) { return edad < 1; }

int main() {
    int edad = -1;
    auto los_mismos_bytes = std::bit_cast<unsigned>(edad);
    std::println("int, {} < 1 da {}", edad, menor_que_uno(edad));
    std::println("unsigned, {} < 1 da {}", los_mismos_bytes, menor_que_uno(los_mismos_bytes));
}
