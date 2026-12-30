#include <print>

int p = 7;

struct Caja {
    static constexpr int algo = 6;
};
struct Lista {
    using algo = int;
};

template <typename T>
int linea() {
    return T::algo * p;
}

int main() {
    std::println("{}", linea<Caja>());
#ifdef LISTA
    std::println("{}", linea<Lista>());
#endif
}
