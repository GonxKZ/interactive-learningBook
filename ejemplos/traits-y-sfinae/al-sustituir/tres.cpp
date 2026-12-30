// Una clase que no admite tipos pequeños, pedida tres veces con el mismo.
template <typename T>
struct Envoltorio {
    static_assert(sizeof(T) >= 8, "solo tipos grandes");
    using tipo = T;
};

template <typename T>
typename Envoltorio<T>::tipo envolver(T x) { return x; }

int main() {
    envolver(7);
    envolver(8);
    envolver(9);
}
