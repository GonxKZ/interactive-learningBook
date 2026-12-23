void sumar(int& total, int n) [[clang::nonblocking]] {
    total += n;
}

void reservar(int*& p) [[clang::nonblocking]] {
    p = new int{7};
}
