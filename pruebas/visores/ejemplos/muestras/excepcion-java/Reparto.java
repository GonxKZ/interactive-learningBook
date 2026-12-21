public class Reparto {
    static int porPersona(int total, int personas) {
        return total / personas;
    }

    public static void main(String[] args) {
        int[] grupos = {4, 2, 0};
        for (int personas : grupos) {
            System.out.println(personas + " personas: " + porPersona(120, personas));
        }
    }
}
