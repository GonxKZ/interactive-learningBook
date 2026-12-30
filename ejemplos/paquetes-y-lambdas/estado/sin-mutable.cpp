int main() {
    auto turno = [n = 0] { return ++n; };
    return turno();
}
