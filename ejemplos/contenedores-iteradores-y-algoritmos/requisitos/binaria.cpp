#include <algorithm>
#include <cstddef>
#include <iterator>
#include <list>
#include <numeric>
#include <print>
#include <vector>

long pasos = 0;

template <typename I>
struct Contado : I {
    Contado() = default;
    Contado(I i) : I(i) {}
    Contado& operator++() {
        ++pasos;
        I::operator++();
        return *this;
    }
    Contado operator++(int) {
        Contado antes = *this;
        ++*this;
        return antes;
    }
};

int main() {
    std::vector<int> v(1'000'000);
    std::iota(v.begin(), v.end(), 0);
    std::list<int> l(v.begin(), v.end());
    long comparaciones = 0;
    auto menor = [&](int a, int b) {
        ++comparaciones;
        return a < b;
    };

    auto i = std::lower_bound(v.begin(), v.end(), 700'000, menor);
    std::println("vector: {}, {} comparaciones", *i, comparaciones);

    comparaciones = 0;
    using Paso = Contado<std::list<int>::iterator>;
    auto j = std::lower_bound(Paso(l.begin()), Paso(l.end()), 700'000, menor);
    std::println("lista:  {}, {} comparaciones y {} pasos", *j, comparaciones,
                 pasos);
}
