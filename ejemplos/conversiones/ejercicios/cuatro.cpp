#include <print>
#include <type_traits>

int main() {
    unsigned u = 1;
    int i = -2;
    short s = 30000;
    char c = 'A';

    static_assert(std::is_same_v<decltype(u + i), unsigned>);
    static_assert(std::is_same_v<decltype(s + s), int>);
    static_assert(std::is_same_v<decltype(u - 1 < 0), bool>);
    static_assert(std::is_same_v<decltype(c * 1.0F), float>);
    std::println("{} {} {} {}", u + i, s + s, u - 1 < 0, c * 1.0F);
}
