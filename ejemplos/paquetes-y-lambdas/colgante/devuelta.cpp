auto crear() {
    int n = 7;
    return [&n] { return n; };
}

int main() { return crear()(); }
