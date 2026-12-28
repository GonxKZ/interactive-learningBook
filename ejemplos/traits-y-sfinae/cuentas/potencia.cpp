double cuadrado(double x) { return x * x; }

template <int N>
double potencia(double x) {
    if constexpr (N == 0) return 1;
    else if constexpr (N % 2 == 0) return cuadrado(potencia<N / 2>(x));
    else return x * potencia<N - 1>(x);
}

double a_la_diez(double x) { return potencia<10>(x); }
