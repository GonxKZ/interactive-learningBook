#include <iterator>
#include <list>
#include <print>
#include <vector>

template <typename I>
void avanzar(I& i, int n) {
    if constexpr (std::random_access_iterator<I>) {
        i += n;
        std::print("de un salto: ");
    } else {
        for (; n > 0; --n) ++i;
        std::print("de uno en uno: ");
    }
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
