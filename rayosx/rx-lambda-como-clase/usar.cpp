int usar(int factor) {
    auto por = [factor](int n) { return n * factor; };
    return por(7);
}
