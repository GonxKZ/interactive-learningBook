int dobles(auto... n) { return (0 + ... + 2 * n); }

int main() { return dobles(1, 2, 3); }
