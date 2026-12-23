int main() {
    auto mayor = []<typename T>(T a, T b) { return a < b ? b : a; };
    return mayor(1, 2.5);
}
