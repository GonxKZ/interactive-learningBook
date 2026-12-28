#include <algorithm>
#include <concepts>
#include <functional>
#include <print>
#include <vector>

using MenorOIgual = std::ranges::less_equal;
static_assert(std::strict_weak_order<MenorOIgual, int, int>);

int main() {
    std::vector<int> v(40, 7);
    v.push_back(1);
    std::ranges::sort(v, MenorOIgual{});
    std::println("{} ... {}", v.front(), v.back());
}
