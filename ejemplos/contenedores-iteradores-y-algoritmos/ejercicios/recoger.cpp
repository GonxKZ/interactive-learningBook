#include <algorithm>
#include <functional>
#include <print>
#include <utility>
#include <vector>

template <std::bidirectional_iterator I, typename P>
std::pair<I, I> recoger(I primero, I ultimo, I sitio, P elegido) {
    return {std::stable_partition(primero, sitio, std::not_fn(elegido)),
            std::stable_partition(sitio, ultimo, elegido)};
}

int main() {
    std::vector v{1, 20, 3, 40, 5, 6, 70, 8, 90};
    auto grande = [](int n) { return n >= 10; };
    auto [desde, hasta] = recoger(v.begin(), v.end(), v.begin() + 5, grande);
    std::println("{}", v);
    std::println("{} {}", desde - v.begin(), hasta - v.begin());
}
