package com.vykronis.common;

import org.junit.jupiter.api.Test;
import java.util.Base64;
import static org.junit.jupiter.api.Assertions.*;

class CryptoServiceTest {
    @Test
    void encryptsAndDecryptsCredentialWithRandomIv() {
        String key = Base64.getEncoder().encodeToString("0123456789abcdef0123456789abcdef".getBytes());
        CryptoService crypto = new CryptoService(key);
        var enc1 = crypto.encrypt("super-secret-api-token");
        var enc2 = crypto.encrypt("super-secret-api-token");
        assertNotEquals(enc1.ivBase64(), enc2.ivBase64());
        assertNotEquals("super-secret-api-token", enc1.encryptedValue());
        assertEquals("super-secret-api-token", crypto.decrypt(enc1.encryptedValue(), enc1.ivBase64()));
    }
}
