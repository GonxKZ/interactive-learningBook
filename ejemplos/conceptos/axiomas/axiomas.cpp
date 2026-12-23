#include <cmath>
#include <functional>
#include <print>
#include <vector>

template <typename T>
void probar(char const* que, auto antes, std::vector<T> const& v) {
    auto empatan = [&](T a, T b) { return !antes(a, b) && !antes(b, a); };
    for (T a : v)
        if (antes(a, a))
            return std::println("{}: {} va antes que {}", que, a, a);
    for (T a : v)
        for (T b : v)
            for (T c : v)
                if (empatan(a, b) && empatan(b, c) && !empatan(a, c))
                    return std::println("{}: empatan {} y {}, y {} y {}, pero "
                                        "no {} y {}", que, a, b, b, c, a, c);
    std::println("{}: ningún fallo", que);
}

int main() {
    probar<int>("<  con int", std::less{}, {1, 2, 2, 3});
    probar<int>("<= con int", std::less_equal{}, {1, 2, 2, 3});
    probar<double>("<  con NaN", std::less{}, {1, NAN, 2});
}
