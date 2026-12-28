#include <print>
#include <ranges>
#include <span>
#include <string_view>
#include <vector>

int main() {
    std::vector<int> v(1'000'000, 7);
    auto primeros = v | std::views::take(3);
    auto alreves = v | std::views::reverse;
    std::println("{} {} {}", sizeof primeros, sizeof alreves,
                 sizeof(std::span<int>));

    primeros[0] = 0;
    std::println("{} {}", v[0], primeros);

    using namespace std::ranges;
    std::println("{} {} {}", view<decltype(primeros)>,
                 view<std::vector<int>>, view<std::string_view>);
}
