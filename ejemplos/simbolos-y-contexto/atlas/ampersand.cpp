#include <print>
#include <utility>

struct Nota {
    void usar() & { std::println("tiene nombre"); }
    void usar() && { std::println("está de paso"); }
};

template <typename T>
void entregar(T&& nota) {
    std::forward<T>(nota).usar();
}

int main() {
    int n = 6;
    int& alias = n;
    int&& temporal = 40 + 2;
    int* donde = &n;
    alias = 12;
    std::println("{} {}", *donde, temporal);

    std::println("{} {}", n & 10, n > 0 && n < 10);

    auto sumar = [&](int cuanto) { n += cuanto; };
    sumar(1);
    std::println("{}", n);

    Nota nota;
    entregar(nota);
    entregar(Nota{});
}
