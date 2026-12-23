#include <print>
#include <string>

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int main() {
    std::println("{}", maximo(3, 7));
    std::println("{}", maximo(2.5, 1.5));
    std::println("{}", maximo(std::string("Ana"), std::string("Zoe")));
}
