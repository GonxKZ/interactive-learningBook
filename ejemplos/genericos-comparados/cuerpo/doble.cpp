template <typename T>
double doble(T const& figura) {
    return 2 * figura.area();
}

int main() {
#ifdef USAR
    doble(7);
#endif
}
