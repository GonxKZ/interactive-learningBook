export module mates;

template <typename T>
bool va_antes(T const& a, T const& b) { return a < b; }

export template <typename T>
T maximo(T a, T b) {
    return va_antes(a, b) ? b : a;
}
