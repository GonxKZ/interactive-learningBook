#include <print>
#include <variant>

int main() {
    std::variant<int, double> v = 2.75;
    std::visit([](int n) { std::println("un entero, {}", n); }, v);
}
