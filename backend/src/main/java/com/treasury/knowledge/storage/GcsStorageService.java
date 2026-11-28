package com.treasury.knowledge.storage;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Google Cloud Storage backend using the JSON API. Authentication relies on the
 * GCE metadata server, which in GKE is fed by Workload Identity.
 */
@Service
@ConditionalOnProperty(name = "app.storage.backend", havingValue = "gcs")
public class GcsStorageService implements StorageService {

    private static final String TOKEN_URL =
            "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token";
    private static final String API = "https://storage.googleapis.com/storage/v1/b/";
    private static final String UPLOAD_API = "https://storage.googleapis.com/upload/storage/v1/b/";

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ObjectMapper mapper = new ObjectMapper();
    private final String bucket;
    private volatile String token;
    private volatile Instant tokenExpiresAt = Instant.EPOCH;

    public GcsStorageService(StorageProperties properties) {
        if (properties.bucket() == null || properties.bucket().isBlank()) {
            throw new IllegalStateException("app.storage.bucket must be set when app.storage.backend=gcs");
        }
        this.bucket = properties.bucket();
    }

    @Override
    public void put(String objectName, byte[] content, String contentType) {
        String url = UPLOAD_API + bucket + "/o?uploadType=media&name=" + encode(objectName);
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .header("Authorization", "Bearer " + accessToken())
                .header("Content-Type", contentType)
                .POST(HttpRequest.BodyPublishers.ofByteArray(content))
                .timeout(Duration.ofSeconds(30))
                .build();
        send(request, "upload " + objectName);
    }

    @Override
    public Optional<byte[]> get(String objectName) {
        String url = API + bucket + "/o/" + encode(objectName) + "?alt=media";
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .header("Authorization", "Bearer " + accessToken())
                .GET()
                .timeout(Duration.ofSeconds(30))
                .build();
        HttpResponse<byte[]> response = send(request, "download " + objectName);
        if (response.statusCode() == 404) {
            return Optional.empty();
        }
        return Optional.ofNullable(response.body());
    }

    @Override
    public void delete(String objectName) {
        String url = API + bucket + "/o/" + encode(objectName);
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .header("Authorization", "Bearer " + accessToken())
                .DELETE()
                .timeout(Duration.ofSeconds(15))
                .build();
        HttpResponse<byte[]> response = send(request, "delete " + objectName);
        if (response.statusCode() != 404 && response.statusCode() >= 300) {
            throw new IllegalStateException("GCS delete failed with status " + response.statusCode());
        }
    }

    @Override
    public String backend() {
        return "gcs";
    }

    @Override
    public boolean healthy() {
        String url = API + bucket + "/o?maxResults=1";
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .header("Authorization", "Bearer " + accessToken())
                    .GET()
                    .timeout(Duration.ofSeconds(5))
                    .build();
            return send(request, "probe").statusCode() < 300;
        } catch (RuntimeException ex) {
            return false;
        }
    }

    private HttpResponse<byte[]> send(HttpRequest request, String action) {
        try {
            return http.send(request, HttpResponse.BodyHandlers.ofByteArray());
        } catch (Exception ex) {
            throw new IllegalStateException("GCS " + action + " failed", ex);
        }
    }

    private synchronized String accessToken() {
        if (token != null && Instant.now().isBefore(tokenExpiresAt.minusSeconds(60))) {
            return token;
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(TOKEN_URL))
                    .header("Metadata-Flavor", "Google")
                    .GET()
                    .timeout(Duration.ofSeconds(5))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                throw new IllegalStateException("Metadata token request returned " + response.statusCode());
            }
            JsonNode body = mapper.readTree(response.body());
            this.token = body.path("access_token").asText();
            long expiresIn = body.path("expires_in").asLong(300);
            this.tokenExpiresAt = Instant.now().plusSeconds(expiresIn);
            return token;
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to obtain GCP access token", ex);
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
