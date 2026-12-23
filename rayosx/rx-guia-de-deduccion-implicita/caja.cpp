template <typename T>
struct Caja {
    Caja(T x) : dentro(x) {}
    T dentro;
};

Caja caja{2.5};
