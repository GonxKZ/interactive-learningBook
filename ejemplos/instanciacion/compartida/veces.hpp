template <typename T>
int veces(T) {
    static int llamadas = 0;
    return ++llamadas;
}
