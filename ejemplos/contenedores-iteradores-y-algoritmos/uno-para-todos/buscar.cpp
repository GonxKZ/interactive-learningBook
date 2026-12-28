#include <forward_list>
#include <iterator>
#include <print>
#include <set>
#include <sstream>
#include <vector>

template <typename I, typename T>
I buscar(I primero, I ultimo, T const& valor) {
    while (primero != ultimo && *primero != valor) ++primero;
    return primero;
}

int main() {
    int a[]{4, 8, 15, 16, 23, 42};
    std::vector v(a, a + 6);
    std::forward_list f(a, a + 6);
    std::set s(a, a + 6);
    std::istringstream texto("4 8 15 16 23 42");
    std::istream_iterator<int> entrada(texto), fin;

    std::println("{}", *buscar(a, a + 6, 16));
    std::println("{}", *buscar(v.begin(), v.end(), 16));
    std::println("{}", *buscar(f.begin(), f.end(), 16));
    std::println("{}", *buscar(s.begin(), s.end(), 16));
    std::println("{}", *buscar(entrada, fin, 16));
}
