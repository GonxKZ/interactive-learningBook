#include <print>
#include <vector>

int main() {
    std::vector<int> v;
    std::size_t antes = v.capacity();
    for (int i = 0; i < 100; ++i) {
        v.push_back(i);
        if (v.capacity() != antes) std::print("{} ", antes = v.capacity());
    }
    std::println("");
}
