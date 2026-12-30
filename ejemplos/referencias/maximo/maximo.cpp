#include <algorithm>
#include <print>

int main() {
    int const& mejor = std::max(3, 7);
    std::println("{}", mejor);
}
