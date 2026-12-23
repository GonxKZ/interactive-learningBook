#include <algorithm>
#include <print>
#include <vector>

int doble(int x) { return x * 2; }
double doble(double x) { return x * 2; }

int main() {
    std::vector v{7, 9};
#ifdef NOMBRE
    std::ranges::transform(v, v.begin(), doble);
#endif
    int (*de_enteros)(int) = doble;
    std::ranges::transform(v, v.begin(), de_enteros);
    std::println("{}", v);
    std::ranges::transform(v, v.begin(), [](int x) { return doble(x); });
    std::println("{}", v);
}
