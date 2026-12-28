#include <print>
#include <vector>

template <typename I>
int distance(I a, I b) { return b - a; }

int main() {
    int fijas[]{7, 9, 4};
    std::vector notas{7, 9, 4};
    std::println("{}", distance(fijas, fijas + 3));
    std::println("{}", ::distance(notas.begin(), notas.end()));
#ifdef VECTOR
    std::println("{}", distance(notas.begin(), notas.end()));
#endif
}
