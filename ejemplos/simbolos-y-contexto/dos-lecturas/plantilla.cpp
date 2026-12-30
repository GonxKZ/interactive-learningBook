#include <print>

template <int N>
int a(int c) {
    return N + c;
}

int main() {
    const int b = 40;
    int c = 2;
    std::println("{}", a < b > (c));
}
