#include <algorithm>
#include <deque>
#include <list>
#include <print>
#include <vector>

int main() {
    int a[]{5, 3, 9, 1};
    std::vector v{5, 3, 9, 1};
    std::deque d{5, 3, 9, 1};
    std::list l{5, 3, 9, 1};

    std::sort(a, a + 4);
    std::sort(v.begin(), v.end());
    std::sort(d.begin(), d.end());
#ifdef LISTA
    std::sort(l.begin(), l.end());
#endif
    std::println("{} {} {} {}", a, v, d, l);
}
