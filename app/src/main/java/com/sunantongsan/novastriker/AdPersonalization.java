package com.sunantongsan.novastriker;

/** Additional publisher restrictions. AdMob still applies the CMP's full consent string. */
final class AdPersonalization {
    private AdPersonalization() {}

    static boolean allowsMediation(boolean adult, boolean currentDecision, String purposes,
            String vendors, String additionalConsent) {
        if (!adult || !currentDecision || !purposes.matches("[01]{4,}")
                || !vendors.matches("[01]{755,}")) return false;
        // TCF purposes 1, 3 and 4, and Google's GVL vendor ID 755.
        if (purposes.charAt(0) != '1' || purposes.charAt(2) != '1'
                || purposes.charAt(3) != '1' || vendors.charAt(754) != '1') return false;
        // Meta is ATP 89. The optional third segment only lists disclosed providers.
        String[] fields = additionalConsent.split("~", -1);
        if (fields.length < 2 || !("1".equals(fields[0]) || "2".equals(fields[0]))) return false;
        for (String id : fields[1].split("\\."))
            if ("89".equals(id)) return true;
        return false;
    }
}
