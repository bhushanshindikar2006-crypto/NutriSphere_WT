package com.nutrisphere.auth;

import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Locale;

/**
 * Pure-Java RFC 6238 / RFC 4226 TOTP implementation (SHA1, 6 digits, 30s period, Base32 secret).
 */
@Service
public class TotpService {

    private static final String BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final int SECRET_BYTES = 20;
    private static final int PERIOD_SECONDS = 30;
    private static final int DIGITS = 6;
    private final SecureRandom secureRandom = new SecureRandom();

    public String generateSecret() {
        byte[] bytes = new byte[SECRET_BYTES];
        secureRandom.nextBytes(bytes);
        return encodeBase32(bytes);
    }

    public String buildOtpAuthUri(String email, String secret) {
        String encodedAccount = URLEncoder.encode(email, StandardCharsets.UTF_8);
        return String.format("otpauth://totp/NutriSphere:%s?secret=%s&issuer=NutriSphere&digits=6&period=30",
            encodedAccount, secret);
    }

    public boolean verifyCode(String base32Secret, String code) {
        return findMatchingBucket(base32Secret, code) != null;
    }

    /**
     * Verifies a 6-digit TOTP code across [-1, 0, +1] 30s steps and returns the matched bucket
     * so callers can enforce single-use replay protection.
     */
    public Long findMatchingBucket(String base32Secret, String code) {
        if (base32Secret == null || base32Secret.isBlank() || code == null) {
            return null;
        }
        String trimmed = code.trim().replaceAll("\\s+", "");
        if (!trimmed.matches("\\d{6}")) {
            return null;
        }
        long currentBucket = System.currentTimeMillis() / 1000L / PERIOD_SECONDS;
        byte[] key = decodeBase32(base32Secret);
        if (key.length == 0) {
            return null;
        }
        for (int offset = -1; offset <= 1; offset++) {
            long candidateBucket = currentBucket + offset;
            String candidate = generateCodeForBucket(key, candidateBucket);
            if (trimmed.equals(candidate)) {
                return candidateBucket;
            }
        }
        return null;
    }

    public String generateCurrentCode(String base32Secret) {
        byte[] key = decodeBase32(base32Secret);
        long bucket = System.currentTimeMillis() / 1000L / PERIOD_SECONDS;
        return generateCodeForBucket(key, bucket);
    }

    private String generateCodeForBucket(byte[] key, long timeIndex) {
        try {
            byte[] data = ByteBuffer.allocate(8).putLong(timeIndex).array();
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] hash = mac.doFinal(data);

            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset] & 0x7F) << 24)
                | ((hash[offset + 1] & 0xFF) << 16)
                | ((hash[offset + 2] & 0xFF) << 8)
                | (hash[offset + 3] & 0xFF);
            int otp = binary % (int) Math.pow(10, DIGITS);
            return String.format("%0" + DIGITS + "d", otp);
        } catch (Exception e) {
            throw new IllegalStateException("Unable to compute TOTP code", e);
        }
    }

    private String encodeBase32(byte[] data) {
        StringBuilder out = new StringBuilder();
        int buffer = data[0];
        int next = 1;
        int bitsLeft = 8;
        while (bitsLeft > 0 || next < data.length) {
            if (bitsLeft < 5) {
                if (next < data.length) {
                    buffer <<= 8;
                    buffer |= (data[next++] & 0xFF);
                    bitsLeft += 8;
                } else {
                    int pad = 5 - bitsLeft;
                    buffer <<= pad;
                    bitsLeft += pad;
                }
            }
            int idx = 0x1F & (buffer >> (bitsLeft - 5));
            bitsLeft -= 5;
            out.append(BASE32_ALPHABET.charAt(idx));
        }
        return out.toString();
    }

    private byte[] decodeBase32(String secret) {
        String clean = secret.trim().replace("=", "").replace(" ", "").toUpperCase(Locale.ROOT);
        int expectedBytes = clean.length() * 5 / 8;
        byte[] result = new byte[expectedBytes];
        int buffer = 0;
        int bitsLeft = 0;
        int count = 0;
        for (char c : clean.toCharArray()) {
            int val = BASE32_ALPHABET.indexOf(c);
            if (val < 0) {
                throw new IllegalArgumentException("Invalid Base32 character in TOTP secret");
            }
            buffer <<= 5;
            buffer |= val & 0x1F;
            bitsLeft += 5;
            if (bitsLeft >= 8) {
                if (count < result.length) {
                    result[count++] = (byte) (buffer >> (bitsLeft - 8));
                }
                bitsLeft -= 8;
            }
        }
        return result;
    }
}
