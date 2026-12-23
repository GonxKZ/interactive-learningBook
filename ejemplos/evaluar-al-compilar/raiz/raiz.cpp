#include <cmath>
#include <print>

constexpr double raiz(double x) {
    if consteval {
        double r = x;
        for (int i = 0; i < 40; ++i) r = (r + x / r) / 2;
        return r;
    } else {
        return std::sqrt(x);
    }
}

constexpr double antes = raiz(2.0);

int main(int argc, char**) {
    double ahora = raiz(argc + 1.0);
    std::println("{}", antes);
    std::println("{}", ahora);
    std::println("{}", antes == ahora);
}
