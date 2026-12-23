extern "C" bool normal(const int& n, void (*avisar)()) {
    int antes = n;
    avisar();
    return antes == n;
}
