int main() {
    auto a = [](int n) { return n + 1; };
    a = [](int n) { return n + 1; };
    return a(1);
}
