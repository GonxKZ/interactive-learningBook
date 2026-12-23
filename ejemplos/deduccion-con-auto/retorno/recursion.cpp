#include <print>

auto factorial(int n) {
    if (n < 2) return 1L;
    return n * factorial(n - 1);
}

int main() {
    std::println("{}", factorial(20));
}
