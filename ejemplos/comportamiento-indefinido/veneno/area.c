int area(int n, int lado) {
    int total = 0;
    for (int i = 0; i < n; i++) total += lado * lado;
    return total;
}
