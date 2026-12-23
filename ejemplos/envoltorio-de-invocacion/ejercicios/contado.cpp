#include <concepts>
#include <functional>
#include <print>
#include <utility>

template <typename F>
class Contado {
public:
    explicit Contado(F f) : f_(std::move(f)) {}

    template <typename... Args>
        requires std::invocable<F&, Args...>
    decltype(auto) operator()(Args&&... args) {
        ++veces_;
        return std::invoke(f_, std::forward<Args>(args)...);
    }
    int veces() const { return veces_; }

private:
    F f_;
    int veces_ = 0;
};

struct Persona {
    int edad;
};

int main() {
    Persona ana{31};
    Contado edad{&Persona::edad};
    edad(ana) = 32;
    int ahora = edad(ana);
    std::println("{}, y se ha preguntado {} veces", ahora, edad.veces());
}
