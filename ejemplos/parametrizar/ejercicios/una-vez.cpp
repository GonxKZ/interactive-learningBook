#include <print>

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int main() {
    int i = 5, j = 3;
    int m = maximo(i++, j);
    std::println("m = {}, i = {}", m, i);
}
