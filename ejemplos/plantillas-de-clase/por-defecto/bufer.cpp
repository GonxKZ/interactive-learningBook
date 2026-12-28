#include <memory>
#include <print>
#include <set>
#include <type_traits>
#include <vector>

template <typename T = char, int N = 16>
struct Bufer {
    T datos[N];
};

int main() {
    std::println("{} {} {}", sizeof(Bufer<>), sizeof(Bufer<int>), sizeof(Bufer<int, 4>));
    static_assert(std::is_same_v<std::vector<int>, std::vector<int, std::allocator<int>>>);
    static_assert(std::is_same_v<std::set<int>, std::set<int, std::less<int>, std::allocator<int>>>);
}
