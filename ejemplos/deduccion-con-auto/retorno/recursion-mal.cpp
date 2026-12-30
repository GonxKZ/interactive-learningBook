auto factorial(int n) {
    return n < 2 ? 1L : n * factorial(n - 1);
}
