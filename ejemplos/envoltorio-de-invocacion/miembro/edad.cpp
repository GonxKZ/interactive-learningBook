#include <functional>
#include <print>
#include <utility>

struct Persona {
    int edad;
};

template <typename F, typename... Args>
decltype(auto) con_parentesis(F&& f, Args&&... args) {
    return std::forward<F>(f)(std::forward<Args>(args)...);
}

template <typename F, typename... Args>
decltype(auto) con_invoke(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int main() {
    Persona ana{31};
#ifdef PARENTESIS
    std::println("{}", con_parentesis(&Persona::edad, ana));
#endif
    std::println("{}", con_invoke(&Persona::edad, ana));
}
