#include <concepts>
#include <print>

template <typename T>
struct Caja {
    T dentro;
    bool operator==(Caja const& otra) const { return dentro == otra.dentro; }
};

template <typename T>
struct Sincera {
    T dentro;
    bool operator==(Sincera const& otra) const
        requires std::equality_comparable<T>
    { return dentro == otra.dentro; }
};

struct SinIgual {};

int main() {
    std::println("{}", std::equality_comparable<Caja<SinIgual>>);
    std::println("{}", std::equality_comparable<Sincera<SinIgual>>);
#ifdef COMPARAR
    return Caja<SinIgual>{} == Caja<SinIgual>{};
#endif
}
