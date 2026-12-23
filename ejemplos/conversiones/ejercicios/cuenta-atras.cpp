#include <print>

int main() {
    int notas[] = {7, 9, 4};
    unsigned n = 3;
#ifdef MAL
    for (unsigned i = n - 1; i >= 0; --i) std::println("{}", notas[i]);
#endif
    for (unsigned i = n; i-- > 0;) std::println("{}", notas[i]);
}
