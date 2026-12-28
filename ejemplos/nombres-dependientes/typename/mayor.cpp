#include <list>
#include <print>
#include <vector>

template <typename Lista>
typename Lista::value_type mayor(Lista const& lista) {
#ifdef SIN
    Lista::const_iterator i = lista.begin();
#else
    typename Lista::const_iterator i = lista.begin();
#endif
    typename Lista::value_type hasta_ahora = *i;
    for (; i != lista.end(); ++i)
        if (hasta_ahora < *i) hasta_ahora = *i;
    return hasta_ahora;
}

int main() {
    std::println("{} {}", mayor(std::vector{3, 9, 4}), mayor(std::list{2.5, 1.0}));
}
