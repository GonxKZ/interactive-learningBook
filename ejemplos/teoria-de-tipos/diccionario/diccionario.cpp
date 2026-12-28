#include <print>

// Lo que hay que saber hacer con un T para que sea un número.
template <class T>
struct Numero {
    T (*suma)(T, T);
    T (*producto)(T, T);
};

constexpr Numero<int> de_int{
    [](int a, int b) { return a + b; },
    [](int a, int b) { return a * b; },
};
constexpr Numero<double> de_double{
    [](double a, double b) { return a + b; },
    [](double a, double b) { return a * b; },
};

template <class T>
T cuadrados(Numero<T> const& con, T x, T y) {
    return con.suma(con.producto(x, x), con.producto(y, y));
}

int main() {
    std::println("{} {}", cuadrados(de_int, 3, 4), cuadrados(de_double, 1.5, 2.0));
}
