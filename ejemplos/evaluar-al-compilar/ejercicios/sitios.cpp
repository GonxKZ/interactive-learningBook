#include <print>

constexpr int donde() {
    if consteval { return 1; }
    return 2;
}

int a = donde();

int main() {
    int b = donde();
    const int c = donde();
    int d[donde()]{};
    d[0] = donde();
    static int e = donde();
    std::println("{} {} {} {} {} {}", a, b, c, sizeof d / 4, d[0], e);
}
