import java.math.BigInteger;

public class Sumar {
    public static void main(String[] args) {
        // region: suma
        int a = 6, b = 7;
        System.out.println(a * b + 1);

        BigInteger x = new BigInteger("60000000000000000000");
        BigInteger y = new BigInteger("70000000000000000000");
        System.out.println(x.multiply(y).add(BigInteger.ONE));
        // endregion
    }
}
