#include <memory>
#include <print>
#include <type_traits>
#include <vector>

template <typename>
class Prestada;
template <typename R, typename... Args>
class Prestada<R(Args...)> {
    void* objeto_;
    R (*llamar_)(void*, Args...);

public:
    template <typename F>
        requires(!std::is_same_v<std::remove_cvref_t<F>, Prestada>)
    Prestada(F&& f)
        : objeto_(const_cast<void*>(
              static_cast<void const*>(std::addressof(f)))),
          llamar_([](void* p, Args... args) -> R {
              return (*static_cast<std::remove_reference_t<F>*>(p))(args...);
          }) {}
    R operator()(Args... args) const { return llamar_(objeto_, args...); }
};

int contar(std::vector<int> const& v, Prestada<bool(int)> sirve) {
    int cuantos = 0;
    for (int n : v) cuantos += sirve(n);
    return cuantos;
}

int main() {
    int limite = 5;
    std::vector v{7, 9, 4, 1};
    std::println("{}", contar(v, [&](int n) { return n > limite; }));
    std::println("{} bytes", sizeof(Prestada<bool(int)>));
}
