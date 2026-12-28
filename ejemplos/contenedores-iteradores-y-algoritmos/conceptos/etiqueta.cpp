#include <iterator>
#include <list>
#include <print>
#include <vector>

template <typename I>
void saltar(I& i, int n, std::input_iterator_tag) {
    std::println("{} pasos", n);
    while (n-- > 0) ++i;
}

template <typename I>
void saltar(I& i, int n, std::random_access_iterator_tag) {
    std::println("un salto");
    i += n;
}

template <typename I>
void saltar(I& i, int n) {
    saltar(i, n, typename std::iterator_traits<I>::iterator_category{});
}

template <std::input_iterator I>
void avanzar(I& i, int n) {
    std::println("{} pasos", n);
    while (n-- > 0) ++i;
}

template <std::random_access_iterator I>
void avanzar(I& i, int n) {
    std::println("un salto");
    i += n;
}

int main() {
    std::vector v{0, 10, 20, 30, 40};
    std::list l{0, 10, 20, 30, 40};
    auto i = v.begin();
    auto j = l.begin();
    saltar(i, 2);
    saltar(j, 2);
    avanzar(i, 2);
    avanzar(j, 2);
    std::println("{} {}", *i, *j);
}
