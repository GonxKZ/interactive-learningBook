#include <print>
#include <string>
#include <tuple>

struct Ficha {
    std::tuple<std::string, int> datos{"Ana", 31};

    template <int N>
    auto const& campo() const { return std::get<N>(datos); }
};

template <typename T>
void escribir(T const& ficha) {
#ifdef SIN
    std::println("{}", ficha.campo<0>());
#else
    std::println("{}", ficha.template campo<0>());
#endif
}

int main() {
    Ficha ana;
    std::println("{}", ana.campo<1>());
    escribir(ana);
}
