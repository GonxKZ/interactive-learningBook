#include <print>
#include <ranges>
#include <vector>

int main() {
    std::vector v{1, 2, 3};
    std::vector w{8, 9};
    std::println("{}", std::views::concat(v, w));
}
