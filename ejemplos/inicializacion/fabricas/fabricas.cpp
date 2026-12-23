#include <memory>
#include <print>
#include <vector>

int main() {
    auto a = std::make_unique<std::vector<int>>(3, 7);
    std::vector<std::vector<int>> b;
    b.emplace_back(3, 7);
    b.push_back({3, 7});
    std::println("{}", *a);
    std::println("{}", b);
}
