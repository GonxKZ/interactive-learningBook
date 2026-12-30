int main() {
    // region: fallos
    int n = 1;
    const int c = 2;
#ifdef CONSTANTE
    int& a = c;
#endif
#ifdef TEMPORAL
    int& b = 42;
#endif
#ifdef VARIABLE
    int&& d = n;
#endif
    // endregion
    return n + c;
}
