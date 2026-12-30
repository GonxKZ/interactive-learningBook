#include <print>

constexpr int donde() {
    if consteval { return 1; }
    return 2;
}

int main() {
    int a = donde();
    const int b = donde();
    const double c = donde();
    const int d = donde() + 0 * a;
    std::println("{} {} {} {}", a, b, c, d);
}
