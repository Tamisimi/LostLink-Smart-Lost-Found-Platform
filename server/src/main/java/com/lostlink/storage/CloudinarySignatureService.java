package com.lostlink.storage;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
public class CloudinarySignatureService {

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final long maxFileSizeBytes;

    public CloudinarySignatureService(
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret,
            @Value("${app.cloudinary.max-file-size-bytes:5242880}") long maxFileSizeBytes) {
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    public record UploadSignatureResponse(
            String cloudName,
            String apiKey,
            String folder,
            long timestamp,
            String signature
    ) {
    }

    public boolean isConfigured() {
        return !cloudName.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank();
    }

    public UploadSignatureResponse generateUploadSignature(String folder, String mimeType, long fileSizeBytes) {
        validateFileMetadata(mimeType, fileSizeBytes);

        if (!isConfigured()) {
            throw new AppException(ErrorCode.INTERNAL_ERROR, "Cloudinary storage is not configured");
        }

        long timestamp = Instant.now().getEpochSecond();
        String targetFolder = (folder == null || folder.isBlank()) ? "lostlink/reports" : folder.trim();

        Map<String, String> paramsToSign = new TreeMap<>();
        paramsToSign.put("folder", targetFolder);
        paramsToSign.put("timestamp", String.valueOf(timestamp));

        String paramString = paramsToSign.entrySet().stream()
                .map(e -> e.getKey() + "=" + e.getValue())
                .collect(Collectors.joining("&"));

        String signature = sha1Hex(paramString + apiSecret);
        return new UploadSignatureResponse(cloudName, apiKey, targetFolder, timestamp, signature);
    }

    public void validateFileMetadata(String mimeType, long fileSizeBytes) {
        if (mimeType == null || !ALLOWED_MIME_TYPES.contains(mimeType.toLowerCase())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Unsupported image type. Allowed: JPEG, PNG, WEBP");
        }
        if (fileSizeBytes <= 0 || fileSizeBytes > maxFileSizeBytes) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "File size must be between 1 byte and " + maxFileSizeBytes + " bytes");
        }
    }

    private String sha1Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-1 algorithm unavailable", e);
        }
    }
}
