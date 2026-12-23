#include <print>
#include <string>

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int main() {
    std::println("{}", maximo(std::string("Zoe"), std::string("Ana")));
    std::println("{}", maximo("Zoe", "Ana"));
}
