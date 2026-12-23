// [[indeterminate]]|P2795R5|§9.13.6|
int main() {
    int x [[indeterminate]];
    x = 0;
    return x;
}
