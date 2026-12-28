#include <functional>
#include <print>
#include <utility>

struct AlSalir {
    ~AlSalir() { std::println("fin"); }
};

template <typename F, typename... Args>
decltype(auto) con_aviso(F&& f, Args&&... args) {
    std::println("principio");
    AlSalir fin;
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

void escribir(int n) { std::println("un {}", n); }
int& misma(int& n) { return n; }

int main() {
    con_aviso(escribir, 7);
    int n = 7;
    con_aviso(misma, n) = 9;
    std::println("{}", n);
}
