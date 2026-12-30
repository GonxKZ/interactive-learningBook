#include <chrono>
#include <iostream>
#include <string>

// region: propios
constexpr long double operator""_km(long double n) { return n * 1000; }
constexpr long double operator""_km(unsigned long long n) { return n * 1000.0L; }
// endregion

int main() {
    // region: usar
    using namespace std::literals;

    std::cout << 1.5_km << ' ' << 2_km << " metros\n";
    std::cout << "a\0b"s.size() << ' ' << std::string("a\0b").size() << " letras\n";
    std::cout << (1min + 30s == 90'000ms ? "es lo mismo" : "no es lo mismo") << '\n';
    // endregion
}
