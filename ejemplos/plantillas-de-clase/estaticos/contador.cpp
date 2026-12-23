#include <print>

template <typename T>
struct Ficha {
    static inline int hechas = 0;
    Ficha() { ++hechas; }
};

int main() {
    Ficha<int> a, b, c;
    Ficha<char> d;
    std::println("{} {}", Ficha<int>::hechas, Ficha<char>::hechas);
}
