int main() {
    int extra = 1;
    int (*sumar)(int) = [extra](int n) { return n + extra; };
    return sumar(2);
}
