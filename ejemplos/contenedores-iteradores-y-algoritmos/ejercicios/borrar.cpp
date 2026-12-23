#include <algorithm>
#include <list>
#include <print>
#include <vector>

template <typename C>
void sin_negativos(C& c) {
    for (auto i = c.begin(); i != c.end();)
        if (*i < 0) i = c.erase(i);
        else ++i;
}

int main() {
    std::vector v{3, -1, -2, 8, -5, 4};
    std::list l{3, -1, -2, 8, -5, 4};
    sin_negativos(v);
    sin_negativos(l);
    std::println("{} {}", v, l);
}
