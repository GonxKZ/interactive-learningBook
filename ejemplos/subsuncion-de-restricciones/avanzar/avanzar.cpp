#include <forward_list>
#include <iterator>
#include <list>
#include <print>
#include <vector>

template <std::forward_iterator I>
void avanzar(I& i, int n) {
    std::println("{} pasos hacia delante", n);
    for (; n > 0; --n) ++i;
}
template <std::bidirectional_iterator I>
void avanzar(I& i, int n) {
    std::println("{} pasos, y puede ser hacia atrás", n);
    for (; n > 0; --n) ++i;
    for (; n < 0; ++n) --i;
}
template <std::random_access_iterator I>
void avanzar(I& i, int n) {
    std::println("un salto de {}", n);
    i += n;
}

int main() {
    std::forward_list f{1, 2, 3};
    std::list l{1, 2, 3};
    std::vector v{1, 2, 3};
    auto a = f.begin();
    auto b = l.end();
    auto c = v.end();
    avanzar(a, 2);
    avanzar(b, -2);
    avanzar(c, -2);
    std::println("{} {} {}", *a, *b, *c);
}
