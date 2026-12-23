template <int N, int D>
struct Divide {
    enum { hay = N % D == 0 || Divide<N, D - 1>::hay };
};
template <int N>
struct Divide<N, 1> {
    enum { hay = 0 };
};

template <int N>
struct Cuantos {
    enum { hay = Cuantos<N - 1>::hay + !Divide<N, N - 1>::hay };
};
template <>
struct Cuantos<1> {
    enum { hay = 0 };
};

static_assert(Cuantos<400>::hay == 78);
