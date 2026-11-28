package com.treasury.knowledge.auth;

import com.treasury.knowledge.user.Role;
import com.treasury.knowledge.user.User;

import java.time.Instant;
import java.util.UUID;

public record UserDto(
        UUID id,
        String email,
        String displayName,
        String department,
        String team,
        String jobTitle,
        Role role
) {
    public static UserDto from(User user) {
        return new UserDto(user.getId(), user.getEmail(), user.getDisplayName(), user.getDepartment(),
                user.getTeam(), user.getJobTitle(), user.getRole());
    }
}
