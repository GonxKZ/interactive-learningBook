#include <print>
#include <vector>

template <typename T>
T media(std::vector<T> const& v) {
    T total{};
    for (T const& x : v) total += x;
    return total / static_cast<int>(v.size());
}

int main() {
    std::println("{}", media(std::vector{1.0, 2.0, 4.0}));
    std::println("{}", media(std::vector{1, 2, 4}));
}
