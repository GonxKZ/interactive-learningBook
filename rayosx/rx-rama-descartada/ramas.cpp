void entero(int);
void otro();

template <typename T>
void con_if(T x) {
    if (sizeof(T) == 4) entero(static_cast<int>(x));
    else otro();
}

template <typename T>
void con_constexpr(T x) {
    if constexpr (sizeof(T) == 4) entero(static_cast<int>(x));
    else otro();
}

template void con_if<int>(int);
template void con_constexpr<int>(int);
