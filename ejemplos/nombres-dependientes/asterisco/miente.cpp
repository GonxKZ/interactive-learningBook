#include <print>

struct Caja {
    static constexpr int algo = 6;
};
struct Lista {
    using algo = int;
};

template <typename T>
int hacer() {
    typename T::algo x = 7;
    return x;
}

int main() {
    std::println("{}", hacer<Lista>());
#ifdef CAJA
    std::println("{}", hacer<Caja>());
#endif
}
