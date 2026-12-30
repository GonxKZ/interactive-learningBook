export module mates;

export template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

template int maximo<int>(int, int);
