template <typename T>
void guardar(T x) {
    if constexpr (sizeof(T) > 100) x.poner(;
}

int main() { guardar(7); }
