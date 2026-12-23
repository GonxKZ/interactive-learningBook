template <typename T>
int imposible(T) {
    int lista[-1 * static_cast<int>(sizeof(T))];
    return lista[0];
}
