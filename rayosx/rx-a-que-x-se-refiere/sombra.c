int x = 1;

int cuenta(int n) {
    int antes = x;
    int x = n;
    if (n > 0) {
        int x = 100;
        n = x;
    }
    return antes + x + n;
}
