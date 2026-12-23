#include <print>
#include <type_traits>
#include <vector>

namespace sobrecarga {
template <typename T>
void vaciar(T& x) { x = T{}; }
template <typename T>
void vaciar(std::vector<T>& v) { v.clear(); }
}

namespace clase {
template <typename T>
struct Vaciar {
    static void hacer(T& x) { x = T{}; }
};
template <typename T>
struct Vaciar<std::vector<T>> {
    static void hacer(std::vector<T>& v) { v.clear(); }
};
template <typename T>
void vaciar(T& x) { Vaciar<T>::hacer(x); }
}

namespace rama {
template <typename T>
void vaciar(T& x) {
    if constexpr (requires { x.clear(); }) x.clear();
    else x = T{};
}
}

int main() {
    std::vector a{7, 9, 4}, b = a, c = a;
    sobrecarga::vaciar(a);
    clase::vaciar(b);
    rama::vaciar(c);
    std::println("{} {} {}", a.size(), b.size(), c.size());
    std::println("{} {} {}", a.capacity(), b.capacity(), c.capacity());

    std::vector d{7, 9, 4};
    d = std::vector<int>{};
    std::println("{}", d.capacity());
}
