#include <print>

int entero(double x) { return static_cast<int>(x); }

int main() {
    std::println("{}", entero(3e10));
}
