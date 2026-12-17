package com.lostlink.storage;

import com.lostlink.common.response.ApiResponse;
import com.lostlink.storage.CloudinarySignatureService.UploadSignatureResponse;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/storage")
@RequiredArgsConstructor
public class StorageController {

    private final CloudinarySignatureService signatureService;

    public record StorageStatusResponse(boolean configured) {
    }

    public record UploadSignatureRequest(
            @NotBlank(message = "MIME type is required") String mimeType,
            @Min(value = 1, message = "File size must be positive") long fileSizeBytes
    ) {
    }

    @GetMapping("/status")
    public ApiResponse<StorageStatusResponse> getStatus() {
        return ApiResponse.ok(new StorageStatusResponse(signatureService.isConfigured()));
    }

    @PostMapping("/upload-signature")
    public ApiResponse<UploadSignatureResponse> getUploadSignature(
            @jakarta.validation.Valid @RequestBody UploadSignatureRequest request) {
        return ApiResponse.ok(signatureService.generateUploadSignature(
                "lostlink/reports", request.mimeType(), request.fileSizeBytes()));
    }
}
