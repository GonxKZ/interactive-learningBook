template <typename T>
int imposible(T) {
    int lista[(sizeof(T) > 0) - 2];
    return lista[0];
}
