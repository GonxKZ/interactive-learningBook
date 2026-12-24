#include <concepts>
#include <memory>
#include <print>
#include <string>
#include <type_traits>

template <typename T>
class Quizas {
    union { T dentro; };
    bool hay = false;

public:
    Quizas() {}
    ~Quizas() = default;
    ~Quizas() requires (!std::is_trivially_destructible_v<T>) {
        if (hay) dentro.~T();
    }
    Quizas(Quizas const&)
        requires (std::copy_constructible<T> &&
                  std::is_trivially_copy_constructible_v<T>) = default;
    Quizas(Quizas const& otro) requires std::copy_constructible<T>
        : hay(otro.hay) {
        if (hay) std::construct_at(&dentro, otro.dentro);
    }
};

template <typename T>
void contar(char const* que) {
    using Q = Quizas<T>;
    std::println("{:<11} {:5} {:5}", que, std::copy_constructible<Q>,
                 std::is_trivially_copy_constructible_v<Q>);
}

int main() {
    contar<int>("int");
    contar<std::string>("string");
    contar<std::unique_ptr<int>>("unique_ptr");
}
