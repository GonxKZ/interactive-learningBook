#include <print>
#include <string>

template <class T>
    requires requires(T x) { x.size(); }
void f(T const& x) { std::println("{}", x.size()); }

struct Cola {
    int cuantos = 3;
    int size() { return cuantos; }
};

int main() {
    f(std::string{"hola"});
#ifdef COLA
    f(Cola{});
#endif
}
