template <typename T>
void guardar(T x) {
    x.no_existe();
}

void usar() { guardar(7); }
