#include <functional>
#include <print>
#include <string>
#include <utility>
#include <variant>

// A y B implica A.
template <class A, class B>
A primero(std::pair<A, B> par) {
    return par.first;
}

// A o B implica B o A.
template <class A, class B>
std::variant<B, A> al_reves(std::variant<A, B> v) {
    if (v.index() == 0) return std::variant<B, A>{std::in_place_index<1>, std::get<0>(v)};
    return std::variant<B, A>{std::in_place_index<0>, std::get<1>(v)};
}

// Si A implica B y B implica C, entonces A implica C.
template <class A, class B, class C>
std::function<C(A)> encadenar(std::function<B(A)> f, std::function<C(B)> g) {
    return [=](A a) { return g(f(a)); };
}

int main() {
    std::println("{}", primero(std::pair{7, 'x'}));
    std::println("{}", std::get<1>(al_reves(std::variant<int, char>{7})));
    std::function<double(int)> mitad = [](int n) { return n / 2.0; };
    std::function<std::string(double)> dictamen = [](double d) { return d < 5 ? "suspende" : "aprueba"; };
    std::println("{}", encadenar(mitad, dictamen)(7));
}
