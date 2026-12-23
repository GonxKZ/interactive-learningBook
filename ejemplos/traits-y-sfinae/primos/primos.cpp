template <int N, int D>
struct Divide {
    enum { hay = N % D == 0 || Divide<N, D - 1>::hay };
};
template <int N>
struct Divide<N, 1> {
    enum { hay = 0 };
};

template <int N>
struct Primo {};

template <int Tiene, int N>
struct Decir {
    static void decir() {}
};
template <int N>
struct Decir<0, N> {
    static void decir() { Primo<N> este = 1; }
};

template <int N>
struct Hasta {
    static void decir() {
        Hasta<N - 1>::decir();
        Decir<Divide<N, N - 1>::hay, N>::decir();
    }
};
template <>
struct Hasta<1> {
    static void decir() {}
};

int main() { Hasta<20>::decir(); }
