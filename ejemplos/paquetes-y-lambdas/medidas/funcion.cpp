#include <cstdio>
#include <cstdlib>
#include <functional>
#include <memory>
#include <new>

int pedidas = 0;

void* operator new(std::size_t n) {
    ++pedidas;
    return std::malloc(n);
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

template <typename F>
void probar(char const* que, F f) {
    int antes = pedidas;
    std::function<int(int)> g = f;
    std::printf("%s: %zu bytes, %d peticiones\n", que, sizeof f,
                pedidas - antes);
}

int main() {
    long a = 1, b = 2, c = 3;
    auto p = std::make_shared<int>(4);
    probar("dos long", [a, b](int n) { return n + int(a + b); });
    probar("tres long", [a, b, c](int n) { return n + int(a + b + c); });
    probar("un shared_ptr", [p](int n) { return n + *p; });
}
