#include <print>

template <class T>
T igual(T) {
    return T{};
}

int main() {
    std::println("{}", igual(5));
}
