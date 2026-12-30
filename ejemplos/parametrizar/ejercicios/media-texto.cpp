#include <string>
#include <vector>

template <typename T>
T media(std::vector<T> const& v) {
    T total{};
    for (T const& x : v) total += x;
    return total / static_cast<int>(v.size());
}

int main() {
    media(std::vector<std::string>{"Ana", "Zoe"});
}
