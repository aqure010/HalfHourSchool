import java.math.*; import java.util.*;
public class Main { static void t(Runnable r) { try { r.run(); } catch (RuntimeException e) { System.out.println(e); } }
 public static void main(String[] a) {
  BigDecimal x = new BigDecimal("10.25"), y = new BigDecimal("3");
  System.out.println(x.add(y) + " " + x.subtract(y) + " " + x.multiply(y) + " " + x.remainder(y) + " " + x.negate() + " " + x.pow(3));
  t(() -> System.out.println(new BigDecimal("1").divide(new BigDecimal("3"))));
  System.out.println(x.divide(y, RoundingMode.HALF_UP) + " " + x.divide(y, 5, RoundingMode.DOWN) + " " + new BigDecimal("1").divide(new BigDecimal("8")) + " " + new BigDecimal("100").divide(new BigDecimal("4")) + " " + new BigDecimal("10").divide(new BigDecimal("2.50")) + " " + new BigDecimal("6.00").divide(new BigDecimal("2")));
  for (RoundingMode m : RoundingMode.values()) if (m != RoundingMode.UNNECESSARY) { for (String s : List.of("2.5", "-2.5", "2.4", "-2.6", "3.5")) System.out.print(new BigDecimal(s).setScale(0, m) + " "); System.out.println(m); }
  t(() -> new BigDecimal("2.55").setScale(1));
  System.out.println(new BigDecimal(0.1)); System.out.println(BigDecimal.valueOf(0.1) + " " + BigDecimal.valueOf(5) + " " + BigDecimal.valueOf(1234, 2) + " " + new BigDecimal(7) + " " + new BigDecimal(7L));
  System.out.println(new BigDecimal("2.0").equals(new BigDecimal("2.00")) + " " + new BigDecimal("2.0").compareTo(new BigDecimal("2.00")) + " " + new BigDecimal("2.0").hashCode() + " " + new BigDecimal("-123456789012345678901.5").hashCode() + " " + new BigDecimal("2.50").stripTrailingZeros() + " " + new BigDecimal("100").stripTrailingZeros() + " " + new BigDecimal("100").stripTrailingZeros().toPlainString());
  System.out.println(new BigDecimal("0.00000012") + " " + new BigDecimal("1E+3") + " " + new BigDecimal("1E+3").toPlainString() + " " + new BigDecimal("123").movePointLeft(2) + " " + new BigDecimal("1.23").movePointRight(4) + " " + x.scale() + " " + x.precision() + " " + x.unscaledValue() + " " + x.signum() + " " + x.intValue() + " " + x.doubleValue());
  System.out.println(String.format("%.2f|%10.1f|%,.2f|%s|%d", x, y, new BigDecimal("1234567.895"), x, new BigInteger("12345678901234567890")));
  t(() -> new BigDecimal("abc")); t(() -> new BigDecimal("")); t(() -> x.divide(BigDecimal.ZERO));
  BigInteger b = new BigInteger("123456789012345678901234567890"), c = BigInteger.valueOf(97);
  System.out.println(b.add(c) + " " + b.multiply(b) + " " + b.divide(c) + " " + b.mod(c) + " " + b.remainder(c) + " " + b.pow(3) + " " + b.gcd(BigInteger.valueOf(30)) + " " + b.negate().mod(c) + " " + b.negate().remainder(c));
  System.out.println(b.hashCode() + " " + b.negate().hashCode() + " " + c.hashCode() + " " + b.bitLength() + " " + b.sqrt() + " " + c.isProbablePrime(20) + " " + c.nextProbablePrime() + " " + c.modPow(BigInteger.TEN, BigInteger.valueOf(1000)) + " " + b.toString(16) + " " + new BigInteger("ff", 16) + " " + b.intValue() + " " + b.longValue() + " " + b.doubleValue() + " " + c.shiftLeft(3) + " " + c.testBit(0));
  t(() -> new BigInteger("12x")); t(() -> b.intValueExact()); t(() -> c.divide(BigInteger.ZERO));
  BigInteger f = BigInteger.ONE; for (int i = 2; i <= 30; i++) f = f.multiply(BigInteger.valueOf(i)); System.out.println(f);
  BigDecimal sum = BigDecimal.ZERO; for (int i = 0; i < 10; i++) sum = sum.add(new BigDecimal("0.10")); System.out.println(sum);
  System.out.println(List.of(new BigDecimal("3.5"), new BigDecimal("1.25")).stream().reduce(BigDecimal.ZERO, BigDecimal::add)); System.out.println(Collections.max(List.of(new BigDecimal("3.5"), new BigDecimal("1.25"))));
 } }
