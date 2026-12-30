#include <algorithm>
#include <cstdlib>
#include <functional>
#include <print>
#include <vector>

struct ConMargen {
    bool operator()(int a, int b) const { return a + 2 < b; }
};
static_assert(std::strict_weak_order<ConMargen, int, int>);

int main() {
    std::vector a{5, 4, 3, 2, 1};
    std::ranges::sort(a, ConMargen{});
    std::println("{}", a);
    ConMargen antes;
    auto empatan = [&](int x, int y) { return !antes(x, y) && !antes(y, x); };
    std::println("{} {} {}", empatan(1, 3), empatan(3, 5), empatan(1, 5));
}
