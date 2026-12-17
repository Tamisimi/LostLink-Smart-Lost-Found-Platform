package com.lostlink.storage;

import com.lostlink.common.exception.AppException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CloudinarySignatureServiceTest {

    @Test
    void generateUploadSignature_returnsSignatureWithoutExposingSecret() {
        CloudinarySignatureService service = new CloudinarySignatureService(
                "demo-cloud", "123456", "super-secret-value", 5_242_880);

        var resp = service.generateUploadSignature("lostlink/reports", "image/jpeg", 1024);

        assertThat(resp.cloudName()).isEqualTo("demo-cloud");
        assertThat(resp.apiKey()).isEqualTo("123456");
        assertThat(resp.signature()).hasSize(40).doesNotContain("super-secret-value");
    }

    @Test
    void generateUploadSignature_rejectsUnsupportedMimeTypeAndOversizedFile() {
        CloudinarySignatureService service = new CloudinarySignatureService(
                "demo-cloud", "123456", "super-secret-value", 5_242_880);

        assertThatThrownBy(() -> service.generateUploadSignature("lostlink/reports", "application/pdf", 1024))
                .isInstanceOf(AppException.class);

        assertThatThrownBy(() -> service.generateUploadSignature("lostlink/reports", "image/png", 10_000_000))
                .isInstanceOf(AppException.class);
    }
}
