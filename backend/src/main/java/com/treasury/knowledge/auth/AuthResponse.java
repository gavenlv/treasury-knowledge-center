package com.treasury.knowledge.auth;

import java.time.Instant;

public record AuthResponse(String token, Instant expiresAt, UserDto user) {
}
