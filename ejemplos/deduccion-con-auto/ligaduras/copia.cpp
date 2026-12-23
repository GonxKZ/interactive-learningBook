#include <print>
#include <utility>

int main() {
    std::pair<int, double> par{1, 2.5};

    auto [a, b] = par;
    a = 10;
    std::println("{}", par.first);

    auto& [c, d] = par;
    c = 10;
    std::println("{}", par.first);
}
