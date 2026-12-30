// contratos|P2900R14|§6.11|__cpp_contracts
int mitad(int x)
    pre(x % 2 == 0)
{
    return x / 2;
}

int main() { return mitad(0); }
