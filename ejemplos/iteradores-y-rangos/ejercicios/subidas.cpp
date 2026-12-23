#include <algorithm>
#include <functional>
#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector temperaturas{12, 14, 13, 15, 18, 17};
    auto cambios = std::views::zip_transform(
        std::minus{}, temperaturas | std::views::drop(1), temperaturas);
    std::println("{}", cambios);
    std::println("{}", std::ranges::max(cambios));
    auto sube = [](auto dos) { return get<0>(dos) < get<1>(dos); };
    std::println("{}", std::ranges::count_if(
                           temperaturas | std::views::pairwise, sube));
}
