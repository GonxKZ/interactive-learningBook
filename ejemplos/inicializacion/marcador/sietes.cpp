#include <print>
#include <vector>

int main() {
    std::vector<int> a(3, 7);
    std::vector<int> b{3, 7};
    std::println("{}", a);
    std::println("{}", b);
}
