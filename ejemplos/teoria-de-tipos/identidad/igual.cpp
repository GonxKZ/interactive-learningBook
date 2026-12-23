#include <print>
#include <string>

template <class T>
T igual(T x) {
    return x;
}

template <>
int igual<int>(int) {
    return 0;
}

int main() {
    std::println("{}", igual(std::string{"hola"}));
    std::println("{}", igual('a'));
    std::println("{}", igual(5));
}
