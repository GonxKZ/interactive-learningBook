#include <print>
#include <vector>

int main() {
    auto mayor = [](auto a, auto b) { return a < b ? b : a; };
    std::println("{} {}", mayor(1, 2), mayor(1, 2.5));

    auto suma = []<typename T>(std::vector<T> const& v) {
        T total{};
        for (T const& x : v) total += x;
        return total;
    };
    std::println("{}", suma(std::vector{1.5, 2.5}));
}
