package com.sunantongsan.novastriker;

public final class AdPersonalizationTest {
    private static final String GOOGLE = "0".repeat(754) + "1";
    private static void check(boolean expected, boolean adult, boolean obtained,
            String purposes, String vendors, String ac) {
        if (AdPersonalization.allowsMediation(adult, obtained, purposes, vendors, ac) != expected)
            throw new AssertionError("Unexpected mediation choice");
    }
    public static void main(String[] args) {
        check(true, true, true, "1011", GOOGLE, "2~17.89.95~dv.111");
        check(true, true, true, "1111", GOOGLE, "1~89");
        check(false, false, true, "1111", GOOGLE, "2~89");
        check(false, true, false, "1111", GOOGLE, "2~89");
        for (String purposes : new String[]{"", "0000", "1010", "1001", "0111"})
            check(false, true, true, purposes, GOOGLE, "2~89");
        check(false, true, true, "1111", "0".repeat(755), "2~89");
        for (String ac : new String[]{"", "2~~dv.89", "2~189.890", "3~89"})
            check(false, true, true, "1111", GOOGLE, ac);
        System.out.println("PASS age, missing/declined consent, individual purposes and vendors, and withdrawal");
    }
}
