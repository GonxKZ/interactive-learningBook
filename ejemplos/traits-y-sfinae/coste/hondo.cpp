template <int N>
struct Cuenta {
    static constexpr int valor = 1 + Cuenta<N - 1>::valor;
};
template <>
struct Cuenta<0> {
    static constexpr int valor = 0;
};

int main() { return Cuenta<2000>::valor - 2000; }
