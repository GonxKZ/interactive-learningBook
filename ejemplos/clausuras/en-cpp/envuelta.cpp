#include <cstdlib>
#include <functional>
#include <memory>
#include <new>
#include <print>

static std::size_t pedidos = 0;

void* operator new(std::size_t n) {
    pedidos += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

template <class F>
void envuelve(const char* que, F f) {
    pedidos = 0;
    std::function<long()> g = f;
    std::size_t n = pedidos;
    std::println("{}: la lambda ocupa {}, function {} y pide {} más", que, sizeof f, sizeof g, n);
    g();
}

int main() {
    long a = 1, b = 2, c = 3;
    envuelve("dos long", [a, b] { return a + b; });
    envuelve("tres long", [a, b, c] { return a + b + c; });
    auto p = std::make_shared<long>(1);
    envuelve("un shared_ptr", [p] { return *p; });
}
