// En lugar de echar la cuenta, se fabrican todos los valores de cada tipo y se cuentan los que son distintos.
#include <algorithm>
#include <optional>
#include <print>
#include <utility>
#include <variant>
#include <vector>

enum class Palo { oros, copas, espadas, bastos };

template <class T>
struct Todos;
template <>
struct Todos<std::monostate> { static std::vector<std::monostate> dar() { return {{}}; } };
template <>
struct Todos<bool> { static std::vector<bool> dar() { return {false, true}; } };
template <>
struct Todos<Palo> {
    static std::vector<Palo> dar() { return {Palo::oros, Palo::copas, Palo::espadas, Palo::bastos}; }
};
template <class T>
struct Todos<std::optional<T>> {
    static std::vector<std::optional<T>> dar() {
        std::vector<std::optional<T>> todos{std::nullopt};
        for (T uno : Todos<T>::dar()) todos.push_back(uno);
        return todos;
    }
};
template <class A, class B>
struct Todos<std::pair<A, B>> {
    static std::vector<std::pair<A, B>> dar() {
        std::vector<std::pair<A, B>> todos;
        for (A a : Todos<A>::dar())
            for (B b : Todos<B>::dar()) todos.emplace_back(a, b);
        return todos;
    }
};
template <class A, class B>
struct Todos<std::variant<A, B>> {
    using V = std::variant<A, B>;
    static std::vector<V> dar() {
        std::vector<V> todos;
        for (A a : Todos<A>::dar()) todos.push_back(V{std::in_place_index<0>, a});
        for (B b : Todos<B>::dar()) todos.push_back(V{std::in_place_index<1>, b});
        return todos;
    }
};
// Una función de A a B es una tabla: qué da con cada valor de A.
template <class A, class B>
struct Funcion { std::vector<B> da; bool operator==(Funcion const&) const = default; };
template <class A, class B>
struct Todos<Funcion<A, B>> {
    static std::vector<Funcion<A, B>> dar() {
        std::vector<Funcion<A, B>> todos{{}};
        for (std::size_t i = 0; i < Todos<A>::dar().size(); ++i) {
            std::vector<Funcion<A, B>> mas;
            for (auto const& hecha : todos)
                for (B b : Todos<B>::dar()) { mas.push_back(hecha); mas.back().da.push_back(b); }
            todos = mas;
        }
        return todos;
    }
};

template <class T>
void contar(char const* nombre) {
    std::vector<T> distintos;
    for (T uno : Todos<T>::dar())
        if (std::ranges::find(distintos, uno) == distintos.end()) distintos.push_back(uno);
    std::println("{}: {}", nombre, distintos.size());
}

template <class A, class B> using pair = std::pair<A, B>;
template <class A, class B> using variant = std::variant<A, B>;
template <class A, class B> using function = Funcion<A, B>;
template <class T> using optional = std::optional<T>;
using std::monostate;
#define CONTAR(...) contar<__VA_ARGS__>(#__VA_ARGS__)

int main() {
    CONTAR(monostate);
    CONTAR(bool);
    CONTAR(Palo);
    CONTAR(optional<Palo>);
    CONTAR(optional<monostate>);
    CONTAR(optional<optional<bool>>);
    CONTAR(pair<Palo, bool>);
    CONTAR(pair<Palo, monostate>);
    CONTAR(pair<pair<bool, bool>, optional<bool>>);
    CONTAR(variant<Palo, bool>);
    CONTAR(variant<bool, bool>);
    CONTAR(variant<bool, optional<bool>>);
    CONTAR(pair<variant<bool, optional<bool>>, Palo>);
    CONTAR(pair<bool, variant<Palo, bool>>);
    CONTAR(variant<pair<bool, Palo>, pair<bool, bool>>);
    CONTAR(function<bool, Palo>);
    CONTAR(function<Palo, bool>);
    CONTAR(function<optional<bool>, bool>);
}
