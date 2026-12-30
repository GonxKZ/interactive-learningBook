#include <algorithm>
#include <list>
#include <print>
#include <vector>

int main() {
    std::vector v{5, 3, 9, 1};
    std::ranges::sort(v);
    std::println("{}", v);
#ifdef LISTA
    std::list l{5, 3, 9, 1};
    std::ranges::sort(l);
#endif
}
