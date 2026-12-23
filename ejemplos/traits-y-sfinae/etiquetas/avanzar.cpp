#include <iterator>
#include <list>
#include <print>
#include <vector>

template <typename I>
void avanzar(I& i, int n, std::input_iterator_tag) {
    for (; n > 0; --n) ++i;
    std::print("de uno en uno: ");
}
template <typename I>
void avanzar(I& i, int n, std::random_access_iterator_tag) {
    i += n;
    std::print("de un salto: ");
}

template <typename I>
void avanzar(I& i, int n) {
    avanzar(i, n, typename std::iterator_traits<I>::iterator_category{});
}

int main() {
    std::vector v{7, 9, 4};
    std::list l{7, 9, 4};
    auto i = v.begin();
    auto j = l.begin();
    avanzar(i, 2);
    std::println("{}", *i);
    avanzar(j, 2);
    std::println("{}", *j);
}
