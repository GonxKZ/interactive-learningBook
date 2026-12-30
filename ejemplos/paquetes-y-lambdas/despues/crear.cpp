auto crear(double tope, double& total) {
    return [tope, &total](double x) {
        if (x > tope) total += x;
        return total;
    };
}
