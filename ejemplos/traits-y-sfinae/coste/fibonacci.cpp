template <int N>
struct Fibonacci {
    static constexpr long valor = Fibonacci<N - 1>::valor + Fibonacci<N - 2>::valor;
};
template <>
struct Fibonacci<0> {
    static constexpr long valor = 0;
};
template <>
struct Fibonacci<1> {
    static constexpr long valor = 1;
};

constexpr long fibonacci(int n) { return n < 2 ? n : fibonacci(n - 1) + fibonacci(n - 2); }

#ifdef FUNCION
static_assert(fibonacci(30) == 832'040);
#else
static_assert(Fibonacci<30>::valor == 832'040);
#endif

int main() {}
