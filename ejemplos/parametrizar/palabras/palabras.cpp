#include <print>

template <class T>
T maximo(T a, T b);

int main() {
    std::println("{}", maximo(3, 7));
}

template <typename Cosa>
Cosa maximo(Cosa a, Cosa b) {
    return a < b ? b : a;
}
