#include <print>

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int main() {
    std::println("{}", maximo<double>(1, 2.5));
    std::println("{}", maximo<int>(1, 2.5));
}
