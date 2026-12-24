#include <new>
#include <print>
#include <string>
#include <type_traits>
#include <utility>

template <typename T>
class Quizas {
    union { T dentro; };
    bool hay = false;

public:
    Quizas() {}
    Quizas(T x) : dentro(std::move(x)), hay(true) {}
    ~Quizas() = default;
    ~Quizas() requires (!std::is_trivially_destructible_v<T>) {
        if (hay) dentro.~T();
    }
};

int main() {
    Quizas<std::string> nombre{"Ana"};
    std::println("{}", std::is_trivially_destructible_v<Quizas<int>>);
    std::println("{}", std::is_trivially_destructible_v<Quizas<std::string>>);
}
