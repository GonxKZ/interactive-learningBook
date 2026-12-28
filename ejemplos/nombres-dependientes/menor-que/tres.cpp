#include <print>

struct Bolsa {
    template <typename T>
    struct De {
        T dentro;
    };
    template <typename T>
    T sacar() const { return T{7}; }
    template <typename T>
    static T vacia() { return T{}; }
};

template <typename B>
void probar(B const* bolsa) {
    typename B::template De<int> una{9};
    std::println("{} {} {}", una.dentro, bolsa->template sacar<int>(),
                 B::template vacia<int>());
}

int main() {
    Bolsa bolsa;
    probar(&bolsa);
}
