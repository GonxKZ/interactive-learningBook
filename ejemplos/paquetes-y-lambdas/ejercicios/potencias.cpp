#include <print>

int main() {
    auto potencia = [](this auto const& yo, int base, int exp) -> int {
        return exp == 0 ? 1 : base * yo(base, exp - 1);
    };
    std::println("{}", potencia(2, 10));
}
