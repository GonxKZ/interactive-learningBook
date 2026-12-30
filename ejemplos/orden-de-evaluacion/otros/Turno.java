class Turno {
    static int van = 0;

    static String siguiente() {
        van++;
        return van == 1 ? "Ada" : "Blas";
    }

    public static void main(String[] args) {
        String turno = siguiente() + " y " + siguiente();
        System.out.println("Java: " + turno);
        int i = 1;
        System.out.println("++i + ++i es " + (++i + ++i));
    }
}
